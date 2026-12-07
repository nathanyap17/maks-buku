"""Mak's Buku API. Endpoints per planning/API_CONTRACT.md."""

import base64
import io
import json
import os
import time
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from PIL import Image, ImageOps

from . import ilmu
from .graph import run_ingest
from .models import Question, Recipe
from .store import get_store, new_id

# override=True so backend/.env wins over inherited process env (a stale
# ILMU_BASE_URL in the shell would otherwise point ILMU calls at a dead host).
load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)

DEFAULT_ORIGINS = "http://localhost:8081,https://nathanyap17.github.io"
IMAGE_TYPES = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
IMAGE_MAX = 8 * 1024 * 1024
AUDIO_MAX = 10 * 1024 * 1024
LONG_SIDE = 2000
RATE_LIMIT = 10  # posts per minute per IP
RATE_WINDOW = 60.0

app = FastAPI(title="Mak's Buku API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", DEFAULT_ORIGINS).split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

_post_times: dict[str, deque[float]] = defaultdict(deque)


def client_key(request: Request) -> str:
    """Rate-limit key. On Cloud Run the direct peer is Google's proxy, so use the
    last X-Forwarded-For entry (the original client) when present."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded.strip():
        return forwarded.split(",")[-1].strip()
    return request.client.host if request.client else "?"


def check_rate(request: Request) -> None:
    ip = client_key(request)
    now = time.monotonic()
    times = _post_times[ip]
    while times and now - times[0] > RATE_WINDOW:
        times.popleft()
    limit = int(os.getenv("RATE_LIMIT", str(RATE_LIMIT)))
    if len(times) >= limit:
        raise HTTPException(429, "Too many requests. Please wait a minute.")
    times.append(now)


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


@app.get("/api/recipes")
def list_recipes() -> dict:
    return {"recipes": [r.model_dump() for r in get_store().list_recipes()]}


@app.get("/api/recipes/{recipe_id}")
def get_recipe(recipe_id: str) -> Recipe:
    recipe = get_store().get_recipe(recipe_id)
    if recipe is None:
        raise HTTPException(404, "Recipe not found.")
    return recipe


@app.get("/api/recipes/{recipe_id}/image")
def get_recipe_image(recipe_id: str) -> Response:
    if get_store().get_recipe(recipe_id) is None:
        raise HTTPException(404, "Recipe not found.")
    image = get_store().get_image(recipe_id)
    if image is None:
        raise HTTPException(404, "No image stored for this recipe.")
    data, media = image
    return Response(content=data, media_type=media)


@app.post("/api/recipes/scan")
def scan_recipe(request: Request, image: UploadFile = File(...)) -> Recipe:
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
    # Store only the re-encoded JPEG (EXIF/GPS stripped), never the raw upload.
    get_store().save_image(recipe.id, data, "jpg")
    get_store().save_recipe(recipe)
    return recipe


@app.post("/api/recipes/{recipe_id}/clarify")
def clarify(
    request: Request,
    recipe_id: str,
    question_id: str = Form(...),
    audio: UploadFile | None = File(None),
    text: str | None = Form(None),
) -> dict:
    check_rate(request)
    store = get_store()
    recipe = store.get_recipe(recipe_id)
    if recipe is None:
        raise HTTPException(404, "Recipe not found.")
    question = next((q for q in recipe.questions if q.id == question_id), None)
    if question is None:
        raise HTTPException(404, "Question not found for this recipe.")
    if question.status == "answered":
        raise HTTPException(400, "This question has already been answered by Mak.")

    audio_bytes: bytes | None = None
    filename = ""
    if not (text and text.strip()):
        if audio is None:
            raise HTTPException(400, "Please record audio or type text.")
        audio_bytes = audio.file.read()
        if not audio_bytes:
            raise HTTPException(400, "No audio was uploaded.")
        if len(audio_bytes) > AUDIO_MAX:
            raise HTTPException(413, f"That audio recording is too big (max {AUDIO_MAX // (1024 * 1024)} MB).")
        filename = audio.filename or "audio.webm"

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
    return {"transcript": transcript, "recipe": recipe.model_dump()}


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
    audio: UploadFile | None = File(None),
    text: str | None = Form(None),
    recipe_id: str | None = Form(None),
) -> dict:
    check_rate(request)
    audio_bytes: bytes | None = None
    filename = ""
    transcript = ""
    if not (text and text.strip()):
        if audio is None:
            raise HTTPException(400, "Please record audio or type text.")
        audio_bytes = audio.file.read()
        if not audio_bytes:
            raise HTTPException(400, "No audio was uploaded.")
        if len(audio_bytes) > AUDIO_MAX:
            raise HTTPException(413, f"That audio recording is too big (max {AUDIO_MAX // (1024 * 1024)} MB).")
        filename = audio.filename or "audio.webm"

    store = get_store()
    context = ""
    if recipe_id:
        recipe = store.get_recipe(recipe_id)
        if recipe is None:
            raise HTTPException(404, "Recipe not found.")
        context = recipe_text(recipe)
    else:
        recipes = store.list_recipes()
        context = "\n\n".join(recipe_text(r) for r in recipes[:30]) or "No recipes stored yet."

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


def recipe_text(recipe: Recipe) -> str:
    lines = [f"Dish: {recipe.title}"]
    lines += [f"- {i.name}: {i.quantity or 'amount not written'}" for i in recipe.ingredients]
    lines += [f"{n}. {s.text}" for n, s in enumerate(recipe.steps, start=1)]
    return "\n".join(lines)
