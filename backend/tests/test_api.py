"""Stage 1 tests. ILMU calls are mocked; no key or network needed."""

import base64
import io
import json
import time as time_mod

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app import ilmu
from app.main import app
from app.store import get_store


@pytest.fixture()
def client(monkeypatch, tmp_path):
    monkeypatch.setenv("STORE", "local")
    monkeypatch.setenv("DATA_DIR", str(tmp_path))
    import app.store as store_mod

    store_mod._store = None  # rebuild with tmp dir
    # Reset rate-limit state between tests
    from app import main as main_mod

    main_mod._post_times.clear()
    monkeypatch.setenv("RATE_LIMIT", "1000")  # only rate-limit tests use the real cap
    yield TestClient(app)
    store_mod._store = None


def fake_ilmu(monkeypatch, audit_questions=None):
    """Patch the three ILMU calls with canned responses."""
    calls = {"vision": [], "chat": [], "asr": [], "tts": []}

    def vision(image_bytes, mime):
        calls["vision"].append(mime)
        return "RESEP TEST\nsantan - agak-agak\ntumis sampai naik bau"

    def chat(system, user, json_mode=False):
        calls["chat"].append(system[:20])
        if "audit" in system:
            return json.dumps({"questions": audit_questions or []})
        return json.dumps(
            {
                "title": "Kari Test",
                "tags": ["test"],
                "ingredients": [{"name": "santan", "quantity": "agak-agak", "note": None}],
                "steps": [{"text": "tumis sampai naik bau", "note": None}],
            }
        )

    def asr(audio_bytes, filename, prompt=""):
        calls["asr"].append(filename)
        return "dua cawan santan"

    def tts(text, language="auto"):
        calls["tts"].append(text)
        return b"FAKEMP3"

    monkeypatch.setattr(ilmu, "vision_transcribe", vision)
    monkeypatch.setattr(ilmu, "chat", chat)
    monkeypatch.setattr(ilmu, "transcribe_audio", asr)
    monkeypatch.setattr(ilmu, "speak", tts)
    return calls


def jpeg_bytes() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (100, 80), "white").save(buf, "JPEG")
    return buf.getvalue()


def scan(client, **overrides):
    headers = overrides.pop("headers", None)
    data = {"image": ("page.jpg", jpeg_bytes(), "image/jpeg")}
    return client.post("/api/recipes/scan", files=data, headers=headers)


def test_scan_creates_recipe_with_questions(client, monkeypatch):
    fake_ilmu(
        monkeypatch,
        audit_questions=[{"target": "i1", "text": "Mak, berapa banyak santan?"}],
    )
    resp = scan(client)
    assert resp.status_code == 200, resp.text
    recipe = resp.json()
    assert recipe["title"] == "Kari Test"
    assert recipe["status"] == "needs_check"
    assert recipe["has_image"] is True
    assert recipe["raw_text"].startswith("RESEP TEST")
    assert recipe["ingredients"][0]["provenance"] == "handwritten"
    q = recipe["questions"][0]
    assert q["status"] == "open" and q["target"] == "i1"


def test_scan_rejects_bad_type_and_oversize(client, monkeypatch):
    fake_ilmu(monkeypatch)
    r = client.post("/api/recipes/scan", files={"image": ("x.txt", b"hello", "text/plain")})
    assert r.status_code == 400
    big = b"\x00" * (8 * 1024 * 1024 + 1)
    r = client.post("/api/recipes/scan", files={"image": ("big.jpg", big, "image/jpeg")})
    assert r.status_code == 413


def test_clarify_text_patches_target_field(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "Mak, berapa santan?"}])
    recipe = scan(client).json()
    qid = recipe["questions"][0]["id"]
    resp = client.post(
        f"/api/recipes/{recipe['id']}/clarify",
        data={"question_id": qid, "text": "dua cawan santan"},
    )
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["transcript"] == "dua cawan santan"
    ing = body["recipe"]["ingredients"][0]
    assert ing["quantity"] == "dua cawan santan"
    assert ing["provenance"] == "voice_confirmed"
    assert body["recipe"]["status"] == "verified"
    assert body["recipe"]["questions"][0]["status"] == "answered"


def test_clarify_audio_uses_asr(client, monkeypatch):
    calls = fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "berapa santan?"}])
    recipe = scan(client).json()
    qid = recipe["questions"][0]["id"]
    resp = client.post(
        f"/api/recipes/{recipe['id']}/clarify",
        files={"audio": ("clip.m4a", b"fakeaudio", "audio/m4a")},
        data={"question_id": qid},
    )
    assert resp.status_code == 200
    assert resp.json()["transcript"] == "dua cawan santan"
    assert calls["asr"] == ["clip.m4a"] * 2  # listens twice, see speech.py


def test_clarify_bad_question_id_404(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "q"}])
    recipe = scan(client).json()
    r = client.post(f"/api/recipes/{recipe['id']}/clarify", data={"question_id": "nope", "text": "x"})
    assert r.status_code == 404


def test_ask_text_returns_answer_and_audio(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "q"}])
    recipe = scan(client).json()
    resp = client.post("/api/recipes/ask", data={"text": "berapa santan?", "recipe_id": recipe["id"]})
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["answer"]
    assert body["recipe_id"] == recipe["id"]
    assert body["audio_mime"] == "audio/mpeg"
    base64.b64decode(body["audio_base64"])  # valid audio


def test_ask_tts_failure_still_returns_answer(client, monkeypatch):
    fake_ilmu(monkeypatch)
    monkeypatch.setattr(ilmu, "speak", lambda text, language="ms": None)
    resp = client.post("/api/recipes/ask", data={"text": "hello"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["audio_base64"] is None
    assert body["answer"]


def test_list_and_get_and_image(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "q"}])
    recipe = scan(client).json()
    listing = client.get("/api/recipes").json()["recipes"]
    assert [r["id"] for r in listing] == [recipe["id"]]
    got = client.get(f"/api/recipes/{recipe['id']}")
    assert got.status_code == 200 and got.json()["id"] == recipe["id"]
    img = client.get(f"/api/recipes/{recipe['id']}/image")
    assert img.status_code == 200 and img.headers["content-type"] == "image/jpeg"
    assert client.get("/api/recipes/missing").status_code == 404
    assert client.get("/api/recipes/missing/image").status_code == 404


def test_rate_limit(client, monkeypatch):
    fake_ilmu(monkeypatch)
    monkeypatch.setenv("RATE_LIMIT", "10")
    for _ in range(10):
        scan(client)
    resp = scan(client)
    assert resp.status_code == 429


def test_ilmu_failure_is_502(client, monkeypatch):
    def boom(*a, **k):
        raise ilmu.IlmuError("ILMU request failed. Please try again.")

    monkeypatch.setattr(ilmu, "vision_transcribe", boom)
    resp = scan(client)
    assert resp.status_code == 502
    assert "detail" in resp.json()


# --- CC review fixes 1-9 ---

def _piexif_jpeg() -> bytes:
    """JPEG with EXIF orientation 6 (rotated 90°) and a GPS tag, like a phone photo."""
    import piexif

    img = Image.new("RGB", (40, 20), "white")
    exif = piexif.dump({
        "0th": {piexif.ImageIFD.Orientation: 6},
        "GPS": {piexif.GPSIFD.GPSLatitudeRef: "N", piexif.GPSIFD.GPSLatitude: ((3, 1), (8, 1), (0, 1))},
    })
    buf = io.BytesIO()
    img.save(buf, "JPEG", exif=exif)
    return buf.getvalue()


def test_fix1_scan_rotates_exif(client, monkeypatch):
    fake_ilmu(monkeypatch)
    captured = {}

    def fake_vision(image_bytes, mime):
        captured["img"] = Image.open(io.BytesIO(image_bytes))
        return "RESEP TEST"

    monkeypatch.setattr(ilmu, "vision_transcribe", fake_vision)
    resp = client.post("/api/recipes/scan", files={"image": ("phone.jpg", _piexif_jpeg(), "image/jpeg")})
    assert resp.status_code == 200
    # Orientation 6 means the 40x20 page becomes 20x40 after transpose.
    assert captured["img"].size == (20, 40)


def test_fix2_stored_image_has_no_exif(client, monkeypatch):
    fake_ilmu(monkeypatch)
    recipe = client.post(
        "/api/recipes/scan", files={"image": ("phone.jpg", _piexif_jpeg(), "image/jpeg")}
    ).json()
    served = client.get(f"/api/recipes/{recipe['id']}/image")
    assert served.status_code == 200
    fresh = Image.open(io.BytesIO(served.content))
    exif = fresh.getexif()
    assert not exif  # GPS and orientation stripped
    assert fresh.size == (20, 40)  # pixels, already rotated


def test_fix3_created_at_set(client, monkeypatch):
    fake_ilmu(monkeypatch)
    recipe = scan(client).json()
    from datetime import datetime

    created = datetime.fromisoformat(recipe["created_at"])
    assert created.tzinfo is not None
    # Newest first now works.
    second = scan(client).json()
    listing = client.get("/api/recipes").json()["recipes"]
    assert [r["id"] for r in listing] == [second["id"], recipe["id"]]


def test_fix4_429_retries_once_then_fails(client, monkeypatch):
    import httpx as _httpx

    calls = {"n": 0}

    class Resp:
        status_code = 429
        headers = {"Retry-After": "0"}
        text = ""

        def json(self):
            return {}

    def fake_post(url, **kw):
        calls["n"] += 1
        return Resp()

    monkeypatch.setattr(_httpx, "post", fake_post)
    monkeypatch.setattr(time_mod, "sleep", lambda s: None)
    with pytest.raises(ilmu.IlmuError):
        ilmu.chat("sys", "user")
    assert calls["n"] == 2  # initial + exactly one retry


def test_fix4_billing_quota_never_retries(client, monkeypatch):
    import httpx as _httpx

    calls = {"n": 0}

    class Resp:
        status_code = 429
        headers = {"Retry-After": "0", "x-ilmu-error-code": "billing.token_quota_exhausted"}
        text = ""

        def json(self):
            return {}

    def fake_post(url, **kw):
        calls["n"] += 1
        return Resp()

    monkeypatch.setattr(_httpx, "post", fake_post)
    monkeypatch.setattr(time_mod, "sleep", lambda s: None)
    with pytest.raises(ilmu.IlmuError):
        ilmu.chat("sys", "user")
    assert calls["n"] == 1


def test_fix5_rate_limit_uses_forwarded_for(client, monkeypatch):
    fake_ilmu(monkeypatch)
    monkeypatch.setenv("RATE_LIMIT", "10")
    hdr = {"X-Forwarded-For": "1.2.3.4, 10.0.0.1"}
    for _ in range(10):
        r = scan(client, headers=hdr)
        assert r.status_code == 200
    assert scan(client, headers=hdr).status_code == 429
    # A different forwarded client is not blocked.
    assert scan(client, headers={"X-Forwarded-For": "5.6.7.8"}).status_code == 200


def test_fix6_routes_are_sync(client, monkeypatch):
    import inspect

    from app.main import ask, clarify, scan_recipe

    assert not inspect.iscoroutinefunction(scan_recipe)
    assert not inspect.iscoroutinefunction(clarify)
    assert not inspect.iscoroutinefunction(ask)


def test_fix7_clarify_extracts_value_keeps_note(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "Mak, berapa santan?"}])

    real_chat = ilmu.chat

    def extract(system, user, json_mode=False):
        if "extract one recipe field" in system:
            return json.dumps({"value": "dua cawan"})
        return real_chat(system, user, json_mode=json_mode)

    monkeypatch.setattr(ilmu, "chat", extract)
    recipe = scan(client).json()
    resp = client.post(
        f"/api/recipes/{recipe['id']}/clarify",
        data={"question_id": recipe["questions"][0]["id"], "text": "Mak guna dua cawan je lah"},
    )
    ing = resp.json()["recipe"]["ingredients"][0]
    assert ing["quantity"] == "dua cawan"
    assert ing["note"] == "Mak guna dua cawan je lah"
    assert ing["provenance"] == "voice_confirmed"


def test_fix8_ask_uses_30_recipes(client, monkeypatch):
    fake_ilmu(monkeypatch)
    seen = {}

    def chat(system, user, json_mode=False):
        if "audit" in system:
            return json.dumps({"questions": []})
        seen["system"] = system
        return json.dumps({"answer": "x"})

    monkeypatch.setattr(ilmu, "chat", chat)
    for _ in range(31):
        client.post("/api/recipes/scan", files={"image": ("p.jpg", jpeg_bytes(), "image/jpeg")})
    client.post("/api/recipes/ask", data={"text": "hi"})
    blocks = seen["system"].count("Dish:")
    assert blocks == 30


def test_fix9_clarify_rejects_answered(client, monkeypatch):
    fake_ilmu(monkeypatch, audit_questions=[{"target": "i1", "text": "q?"}])
    recipe = scan(client).json()
    qid = recipe["questions"][0]["id"]
    ok = client.post(f"/api/recipes/{recipe['id']}/clarify", data={"question_id": qid, "text": "one"})
    assert ok.status_code == 200
    again = client.post(f"/api/recipes/{recipe['id']}/clarify", data={"question_id": qid, "text": "two"})
    assert again.status_code == 400


def test_speech_calls_do_not_force_malay(monkeypatch):
    """Mandarin-English speech must not be sent with a Malay language hint."""
    sent = []

    class Reply:
        status_code = 200
        content = b"MP3"

        def json(self):
            return {"text": "我放两汤匙 soy sauce"}

    monkeypatch.setenv("ILMU_API_KEY", "test")
    monkeypatch.setattr(ilmu.httpx, "post", lambda url, **kw: sent.append(kw) or Reply())
    assert ilmu.transcribe_audio(b"x", "a.m4a") == "我放两汤匙 soy sauce"
    assert ilmu.speak("蒸二十分钟") == b"MP3"
    assert "language" not in sent[0]["data"]
    assert sent[1]["json"]["language"] == "auto"


def test_ask_with_silent_audio_asks_again(client, monkeypatch):
    fake_ilmu(monkeypatch)
    monkeypatch.setattr(ilmu, "transcribe_audio", lambda *a, **k: "")
    res = client.post("/api/recipes/ask", files={"audio": ("q.m4a", b"x", "audio/mp4")})
    assert res.status_code == 400
