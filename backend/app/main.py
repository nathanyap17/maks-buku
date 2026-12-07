"""Mak's Buku API. Endpoints per planning/API_CONTRACT.md."""

import base64
import io
import json
import os
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from PIL import Image, ImageOps

from . import ilmu
from .graph import run_ingest
from .kitchen import Maybe, friend_names, view, visible_ids, visible_recipe
from .kitchen import router as kitchen_routes
from .limits import _post_times, check_rate  # noqa: F401 (tests reset _post_times)
from .models import AdaptBody, Question, Recipe
from .scout import Lang, run_adapt, run_scout
from .store import get_store, new_id

# override=True so backend/.env wins over inherited process env (a stale
# ILMU_BASE_URL in the shell would otherwise point ILMU calls at a dead host).
load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)

DEFAULT_ORIGINS = "http://localhost:8081,https://nathanyap17.github.io"
IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
IMAGE_MAX = 8 * 1024 * 1024
AUDIO_MAX = 10 * 1024 * 1024
LONG_SIDE = 2000

app = FastAPI(title="Mak's Buku API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(","),
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)

app.include_router(kitchen_routes)


@app.exception_handler(RequestValidationError)
def invalid_request(_request: Request, _exc: RequestValidationError) -> JSONResponse:
    """Keep `detail` a plain message the app can show."""
    return JSONResponse({"detail": "Something is empty or too long. Please check it. 有些内容是空的或太长，请检查。"}, 422)


def ilmu_fail(exc: ilmu.IlmuError) -> HTTPException:
    return HTTPException(502, str(exc))


def downscale(image_bytes: bytes) -> tuple[bytes, str]:
    """Re-encode to JPEG at <=2000px on the long side, applying EXIF rotation.
    Re-encoding also strips EXIF metadata (including GPS), so only clean pixels are stored and served."""
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img = ImageOps.exif_transpose(img)
        img = img.convert("RGB")
        if max(img.size) > LONG_SIDE:
            img.thumbnail((LONG_SIDE, LONG_SIDE))
        out = io.BytesIO()
        img.save(out, "JPEG", quality=85)
        return out.getvalue(), "image/jpeg"
    except Exception:
        raise HTTPException(400, "That file is not a readable image (jpeg/png/webp only).")


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "ilmu_configured": bool(os.getenv("ILMU_API_KEY", "").strip()),
        "store": os.getenv("STORE", "local"),
    }


@app.get("/card.png")
def card_image() -> FileResponse:
    """Preview picture that WhatsApp shows for shared links."""
    return FileResponse(Path(__file__).parent / "card.png", headers={"Cache-Control": "public, max-age=86400"})


@app.get("/api/recipes")
def list_recipes(kitchen: Maybe) -> dict:
    names = friend_names(kitchen)
    return {"recipes": [view(r, kitchen, names) for r in get_store().list_recipes(visible_ids(kitchen))]}


@app.get("/api/recipes/{recipe_id}")
def get_recipe(recipe_id: str, kitchen: Maybe) -> dict:
    return view(visible_recipe(recipe_id, kitchen), kitchen)


@app.get("/api/recipes/{recipe_id}/image")
def get_recipe_image(recipe_id: str, kitchen: Maybe) -> Response:
    visible_recipe(recipe_id, kitchen)
    image = get_store().get_image(recipe_id)
    if image is None:
        raise HTTPException(404, "No image stored for this recipe.")
    data, media = image
    return Response(content=data, media_type=media)


@app.post("/api/recipes/scan")
def scan_recipe(request: Request, kitchen: Maybe, image: UploadFile = File(...)) -> dict:
    check_rate(request)
    if image.content_type not in IMAGE_TYPES:
        raise HTTPException(400, "Please upload a jpeg, png or webp image.")
    # Plain def + sync read: blocking ILMU calls run in FastAPI's threadpool,
    # so one scan doesn't freeze other requests.
    raw = image.file.read()
    if len(raw) > IMAGE_MAX:
        raise HTTPException(413, f"That image is too big (max {IMAGE_MAX // (1024 * 1024)} MB).")
    if not raw:
        raise HTTPException(400, "No image was uploaded.")
    data, mime = downscale(raw)
    recipe_id = new_id()
    try:
        recipe = run_ingest(recipe_id, data, mime)
    except ilmu.IlmuError as exc:
        raise ilmu_fail(exc)
    except Exception:
        raise HTTPException(502, "Could not read that page. Please try a clearer photo.")
    recipe.created_at = datetime.now(timezone.utc).isoformat()
    recipe.kitchen_id = kitchen.id if kitchen else ""
    # Store only the re-encoded JPEG (EXIF/GPS stripped), never the raw upload.
    get_store().save_image(recipe.id, data, "jpg")
    get_store().save_recipe(recipe)
    return view(recipe, kitchen)


def read_audio(text: str | None, audio: UploadFile | None) -> tuple[bytes | None, str]:
    """The recording and its file name, or (None, "") when text was typed instead."""
    if text and text.strip():
        return None, ""
    if audio is None:
        raise HTTPException(400, "Please record audio or type text.")
    data = audio.file.read()
    if not data:
        raise HTTPException(400, "No audio was uploaded.")
    if len(data) > AUDIO_MAX:
        raise HTTPException(413, f"That audio recording is too big (max {AUDIO_MAX // (1024 * 1024)} MB).")
    return data, audio.filename or "audio.webm"


@app.post("/api/recipes/{recipe_id}/clarify")
def clarify(
    request: Request,
    recipe_id: str,
    kitchen: Maybe,
    question_id: str = Form(...),
    audio: UploadFile | None = File(None),
    text: str | None = Form(None),
) -> dict:
    check_rate(request)
    store = get_store()
    recipe = visible_recipe(recipe_id, kitchen)
    if recipe.kitchen_id and (kitchen is None or recipe.kitchen_id != kitchen.id):
        raise HTTPException(403, "Save this recipe to your own book first. 请先存进自己的食谱。")
    question = next((q for q in recipe.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(404, "Question not found for this recipe.")
    if question.status == "answered":
        raise HTTPException(400, "This question has already been answered by Mak.")

    audio_bytes, filename = read_audio(text, audio)

    prompt = f"{recipe.title}. {question.text}"
    try:
        if audio_bytes is not None:
            transcript = ilmu.transcribe_audio(audio_bytes, filename, prompt=prompt)
        else:
            transcript = text.strip()
        if not transcript:
            raise HTTPException(400, "Could not hear an answer. Please try again. 听不清楚，请再说一次。")
        patch_recipe_field(recipe, question, transcript)
    except ilmu.IlmuError as exc:
        raise ilmu_fail(exc)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Could not save that answer. Please try again.")

    question.status = "answered"
    if not recipe.open_questions():
        recipe.status = "verified"
    store.save_recipe(recipe)
    return {"transcript": transcript, "recipe": view(recipe, kitchen)}


EXTRACT_SYSTEM = """You extract one recipe field value from a mother's spoken answer. She may mix Mandarin, English and Malay.
Return ONLY a JSON object: {"value": "<the concrete value for the asked field, in her own words and language, kept short>"}
Never translate. Example: "我放两汤匙 soy sauce 就够了" gives {"value": "两汤匙"}.
If the spoken answer does not contain the value, use the spoken answer text itself."""


def patch_recipe_field(recipe: Recipe, question: Question, transcript: str) -> None:
    """Patch only the targeted field with a short extracted value; keep the full
    transcript as a note. Flips provenance to voice_confirmed."""
    target = question.target
    value = transcript
    note: str | None = None
    try:
        payload = json.dumps({"question": question.text, "answer": transcript}, ensure_ascii=False)
        extracted = json.loads(ilmu.chat(EXTRACT_SYSTEM, payload, json_mode=True))
        value = (extracted.get("value") or transcript).strip()
        if value != transcript:
            note = transcript
    except Exception:
        value = transcript  # extraction is best-effort; fall back to the raw transcript

    for ing in recipe.ingredients:
        if ing.id == target:
            ing.quantity = value
            if note:
                ing.note = note if not ing.note else f"{ing.note}; {note}"
            ing.provenance = "voice_confirmed"
            return
    for step in recipe.steps:
        if step.id == target:
            step.text = f"{step.text} ({value})"
            if note:
                step.note = note if not step.note else f"{step.note}; {note}"
            step.provenance = "voice_confirmed"
            return
    # No specific target: attach the answer as a voice note.
    recipe.raw_text += f"\n[Voice note] {question.text} -> {transcript}"


@app.post("/api/recipes/ask")
def ask(
    request: Request,
    kitchen: Maybe,
    audio: UploadFile | None = File(None),
    text: str | None = Form(None),
    recipe_id: str | None = Form(None),
) -> dict:
    check_rate(request)
    audio_bytes, filename = read_audio(text, audio)

    if recipe_id:
        context = recipe_text(visible_recipe(recipe_id, kitchen))
    else:
        names = friend_names(kitchen)
        # Own recipes first, so friends' books never push them out of the 30.
        recipes = sorted(get_store().list_recipes(visible_ids(kitchen)), key=lambda r: r.kitchen_id in names)
        context = "\n\n".join(recipe_text(r, names.get(r.kitchen_id, "")) for r in recipes[:30]) or "No recipes stored yet."

    try:
        if audio_bytes is not None:
            transcript = ilmu.transcribe_audio(audio_bytes, filename, prompt=context[:500])
        else:
            transcript = text.strip()
        if not transcript:
            raise HTTPException(400, "Could not hear a question. Please try again. 听不清楚，请再说一次。")
        answer = ilmu.chat(
            "You answer cooking questions for a Malaysian family, using ONLY the recipes below. "
            "If the answer is not in the recipes, say you don't know and suggest asking Mum. "
            "Reply the way the question was asked: Mandarin for Mandarin, English for English, Malay for Malay, "
            "and the same natural mix if it was mixed. The question comes from speech recognition, so a word "
            "may be misheard; match it to the closest word in the recipes. "
            "The reply is read aloud: 1-2 short sentences, no lists, no brackets, no emoji, "
            "and units in full (tablespoons, not tbsp).\n\n"
            f"Recipes:\n{context}",
            transcript,
        )
        speech = ilmu.speak(answer)
    except ilmu.IlmuError as exc:
        raise ilmu_fail(exc)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Could not answer that. Please try again.")

    audio_b64 = base64.b64encode(speech).decode() if speech else None
    return {
        "transcript": transcript,
        "answer": answer,
        "recipe_id": recipe_id,
        "audio_base64": audio_b64,
        "audio_mime": "audio/mpeg" if audio_b64 else None,
    }


@app.post("/api/scout")
def scout(
    request: Request,
    kitchen: Maybe,
    recipe_id: str | None = Form(None),
    dish: str = Form("", max_length=120),
    text: str | None = Form(None, max_length=300),
    audio: UploadFile | None = File(None),
    lang: Lang = Form("both"),
) -> dict:
    """Look up published versions of a dish. With recipe_id they are compared with that recipe.
    The wish (typed or spoken) is optional when a dish or recipe is given."""
    check_rate(request, "scout", 0.3)  # each run pays for web searches
    recipe = visible_recipe(recipe_id, kitchen) if recipe_id else None
    try:
        wish = (text or "").strip()
        if audio is not None and not wish:
            data, filename = read_audio(None, audio)
            wish = ilmu.transcribe_audio(data, filename, prompt=recipe.title if recipe else "")
            if not wish:
                raise HTTPException(400, "Could not hear that. Please try again. 听不清楚，请再说一次。")
        name = recipe.title if recipe else dish.strip() or wish
        if not name:
            raise HTTPException(400, "Please name a dish. 请说一道菜。")
        report = run_scout(name, wish, recipe, lang)
    except ilmu.IlmuError as exc:
        raise ilmu_fail(exc)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(502, "Could not look that up. Please try again. 请再试一次。")
    if not report["versions"]:
        raise HTTPException(404, "No good recipe pages found. Try another name. 找不到合适的食谱，换个名字试试。")
    return {"dish": name, "wish": wish, **report}


@app.post("/api/recipes/{recipe_id}/adapt")
def adapt(request: Request, recipe_id: str, kitchen: Maybe, body: AdaptBody) -> dict:
    """Preview the recipe with the chosen changes. Saving it is a separate call (/versions)."""
    check_rate(request)
    recipe = visible_recipe(recipe_id, kitchen)
    try:
        return view(run_adapt(recipe, body.changes), kitchen)
    except ilmu.IlmuError as exc:
        raise ilmu_fail(exc)
    except Exception:
        raise HTTPException(502, "Could not adapt the recipe. Please try again. 请再试一次。")


def recipe_text(recipe: Recipe, kitchen_name: str = "") -> str:
    lines = [f"Dish: {recipe.title}" + (f" (from {kitchen_name})" if kitchen_name else "")]
    lines += [f"- {i.name}: {i.quantity or 'amount not written'}" for i in recipe.ingredients]
    lines += [f"{n}. {s.text}" for n, s in enumerate(recipe.steps, start=1)]
    return "\n".join(lines)
