"""Thin client for the ILMU API (see planning/ILMU_API.md).

OpenAI-compatible: /chat/completions, /audio/transcriptions, /audio/speech.
"""

import base64
import mimetypes
import os
import time
from pathlib import Path
from typing import Optional

import httpx
from dotenv import load_dotenv

# backend/.env must beat any inherited ILMU_BASE_URL/ILMU_API_KEY in the process env.
load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=True)

BASE_URL = os.getenv("ILMU_BASE_URL", "https://api.ilmu.ai/v1")
MODELS = {
    "vision": os.getenv("MODEL_VISION", "ilmu-vision-v1.3"),
    "chat": os.getenv("MODEL_CHAT", "ilmu-v3.1"),
    "asr": os.getenv("MODEL_ASR", "ilmu-asr-v4.2"),
    "repair": os.getenv("MODEL_REPAIR", "ilmu-glm-5.3"),
    "tts": os.getenv("MODEL_TTS", "ilmu-tts-v2.1"),
    "search": os.getenv("MODEL_SEARCH", "ilmu-glm-5.3-flash"),
}
# Web search reports its sources only on ILMU's Messages endpoint.
SEARCH_URL = os.getenv("ILMU_SEARCH_URL", "https://api.ilmu.ai/anthropic/v1/messages")
TIMEOUT = 120.0


class IlmuError(Exception):
    """Raised for any ILMU failure; message is safe to show in the app."""


def _key() -> str:
    key = os.getenv("ILMU_API_KEY", "").strip()
    if not key:
        raise IlmuError("ILMU_API_KEY is not configured.")
    return key


def _headers() -> dict:
    return {"Authorization": f"Bearer {_key()}"}


def _post(path: str, json_body: dict, _retried: bool = False, timeout: float = TIMEOUT) -> dict:
    """path: under BASE_URL, or a full URL."""
    try:
        resp = httpx.post(
            path if path.startswith("http") else f"{BASE_URL}{path}", headers=_headers(), json=json_body, timeout=timeout
        )
    except httpx.HTTPError:
        raise IlmuError("Could not reach the ILMU service.")
    if resp.status_code == 429:
        # Billing exhaustion will not recover by waiting — fail immediately.
        if _retried or timeout < TIMEOUT or resp.headers.get("x-ilmu-error-code") == "billing.token_quota_exhausted":
            raise IlmuError("ILMU is busy or out of credit. Please try again later.")
        wait = float(resp.headers.get("Retry-After", "5") or 5)
        time.sleep(min(wait, 30))
        return _post(path, json_body, _retried=True)  # one retry only
    if resp.status_code != 200:
        raise IlmuError("ILMU request failed. Please try again.")
    return resp.json()


def chat(system: str, user: str, json_mode: bool = False, model: str = "chat", timeout: float = TIMEOUT, effort: str = "") -> str:
    """Text completion, ilmu-v3.1 unless `model` names another entry in MODELS.
    json_mode adds response_format json_object."""
    body = {
        "model": MODELS[model],
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.2,
    }
    if effort:
        body["reasoning_effort"] = effort
    if json_mode:
        body["response_format"] = {"type": "json_object"}
    data = _post("/chat/completions", body, timeout=timeout)
    content = data["choices"][0]["message"]["content"]
    return _unfence(content)


def _unfence(content: str) -> str:
    """Model replies can start with a newline and may wrap JSON in code fences."""
    return content.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()


def web_search(system: str, user: str) -> tuple[str, dict[str, str], list[str]]:
    """Let ILMU's search model look things up. Returns its reply, the pages it
    really found ({url: title}) and the queries it ran."""
    data = _post(
        SEARCH_URL,
        {
            "model": MODELS["search"],
            "max_tokens": 4000,
            "system": system,
            "tools": [{"type": "web_search_20250305", "name": "web_search"}],
            "messages": [{"role": "user", "content": user}],
        },
    )
    reply, pages, queries = "", {}, []
    for block in data.get("content", []):
        if block["type"] == "text":
            reply = block["text"]  # the last text block is the answer
        elif block["type"] == "server_tool_use":
            queries.append(str(block.get("input", {}).get("query", "")))
        elif block["type"] == "web_search_tool_result" and isinstance(block.get("content"), list):
            pages |= {r["url"]: r.get("title", "") for r in block["content"] if r.get("url")}
    return _unfence(reply), pages, [q for q in queries if q]


def vision_transcribe(image_bytes: bytes, mime: str) -> str:
    """ilmu-vision-v1.3 handwriting transcription. Plain text: no json_object, no tools."""
    b64 = base64.b64encode(image_bytes).decode()
    body = {
        "model": MODELS["vision"],
        "messages": [
            {
                "role": "user",
                "content": [
                    {
                        "type": "text",
                        "text": (
                            "Transcribe this handwritten recipe page exactly as written, "
                            "line by line. Keep the original language, spellings "
                            "and script (Chinese, English and Malay may be mixed in one "
                            "line). Do not translate, fix, or "
                            "summarise. Output only the transcription text."
                        ),
                    },
                    {
                        "type": "image_url",
                        "image_url": {"url": f"data:{mime};base64,{b64}"},
                    },
                ],
            }
        ],
        "temperature": 0.0,
    }
    data = _post("/chat/completions", body)
    return data["choices"][0]["message"]["content"].strip()


def transcribe_audio(audio_bytes: bytes, filename: str, language: str = "") -> str:
    """ilmu-asr-v4.2 speech-to-text via multipart upload. See speech.py for mixed languages.
    No `prompt`: in our tests it made no useful difference."""
    mime = mimetypes.guess_type(filename)[0] or "application/octet-stream"
    try:
        resp = httpx.post(
            f"{BASE_URL}/audio/transcriptions",
            headers=_headers(),
            files={"file": (filename, audio_bytes, mime)},
            data={"model": MODELS["asr"], **({"language": language} if language else {})},
            timeout=TIMEOUT,
        )
    except httpx.HTTPError:
        raise IlmuError("Could not reach the ILMU service.")
    if resp.status_code != 200:
        raise IlmuError("Could not understand that audio. Please try again.")
    return resp.json().get("text", "").strip()


def speak(text: str, language: str = "auto") -> Optional[bytes]:
    """ilmu-tts-v2.1 text-to-speech. Returns mp3 bytes, or None on failure (contract: don't fail the answer)."""
    try:
        resp = httpx.post(
            f"{BASE_URL}/audio/speech",
            headers=_headers(),
            json={
                "model": MODELS["tts"],
                "input": text,
                "voice": "voice_1",
                "language": language,
                "response_format": "mp3",
            },
            timeout=TIMEOUT,
        )
    except httpx.HTTPError:
        return None
    if resp.status_code != 200:
        return None
    return resp.content
