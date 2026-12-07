"""Smoke-test the ILMU key and models. Spends a few sen. Never prints the key.

Run: backend\\.venv\\Scripts\\python scripts\\check_ilmu.py
"""

import io
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv(Path(__file__).resolve().parents[1] / "backend" / ".env")
key = os.getenv("ILMU_API_KEY", "").strip()
if not key:
    sys.exit("ILMU_API_KEY is empty. Fill it in backend/.env")

client = OpenAI(api_key=key, base_url=os.getenv("ILMU_BASE_URL", "https://api.ilmu.ai/v1"), timeout=120)
failed = []
speech = b""


def check(name, fn):
    try:
        print(f"OK    {name}: {fn()}")
    except Exception as exc:  # report every model, not just the first failure
        failed.append(name)
        print(f"FAIL  {name}: {type(exc).__name__}: {str(exc).replace(key, '***')[:300]}")


def chat():
    reply = client.chat.completions.create(
        model="ilmu-v3.1", messages=[{"role": "user", "content": "Jawab satu perkataan: santan itu apa?"}]
    )
    return reply.choices[0].message.content[:80]


def tts():
    global speech
    reply = client.audio.speech.create(
        model="ilmu-tts-v2.1", voice="voice_1", input="Mak guna dua keping asam keping.", response_format="mp3"
    )
    speech = reply.content
    return f"{len(speech)} bytes"


def asr():
    if not speech:
        raise RuntimeError("skipped, no TTS audio")
    audio = io.BytesIO(speech)
    audio.name = "sample.mp3"
    return client.audio.transcriptions.create(model="ilmu-asr-v4.2", file=audio).text


def vision():
    from PIL import Image, ImageDraw
    import base64

    image = Image.new("RGB", (400, 120), "white")
    ImageDraw.Draw(image).text((20, 50), "santan 200ml", fill="black")
    buffer = io.BytesIO()
    image.save(buffer, "PNG")
    url = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode()
    reply = client.chat.completions.create(
        model="ilmu-vision-v1.3",
        messages=[{"role": "user", "content": [
            {"type": "text", "text": "Transcribe the text in this image."},
            {"type": "image_url", "image_url": {"url": url}},
        ]}],
    )
    return reply.choices[0].message.content[:80]


for label, step in (("chat", chat), ("tts", tts), ("asr", asr), ("vision", vision)):
    check(label, step)
sys.exit(1 if failed else 0)
