# API contract

Base: `http://localhost:8080` locally, Cloud Run URL in production. JSON unless noted.

## Data model

```jsonc
Recipe {
  "id": "string",
  "title": "string",
  "tags": ["string"],
  "ingredients": [{ "id": "i1", "name": "santan", "quantity": "agak-agak" , "note": null, "provenance": "handwritten" }],
  "steps":       [{ "id": "s1", "text": "tumis sampai naik bau", "note": null, "provenance": "handwritten" }],
  "questions":   [{ "id": "q1", "target": "i1", "text": "Mak, berapa banyak santan?", "status": "open" }],  // max 3 open; status: open | answered
  "status": "needs_check",          // needs_check | verified
  "raw_text": "vision transcription",
  "has_image": true,
  "created_at": "ISO-8601"
}
// provenance: "handwritten" | "voice_confirmed"
```

## Endpoints

| Method, path | Request | Response |
|---|---|---|
| `GET /health` | | `{"status":"ok","ilmu_configured":bool,"store":"local\|gcp"}` |
| `GET /api/recipes` | | `{"recipes":[Recipe]}` newest first |
| `GET /api/recipes/{id}` | | `Recipe` |
| `GET /api/recipes/{id}/image` | | original page image bytes |
| `POST /api/recipes/scan` | multipart `image` (jpeg/png/webp, ≤8 MB) | `Recipe` |
| `POST /api/recipes/{id}/clarify` | multipart `question_id` + `audio` **or** `text` | `{"transcript":"...","recipe":Recipe}` |
| `POST /api/recipes/ask` | multipart `audio` **or** `text`, optional `recipe_id` | `{"transcript":"...","answer":"...","recipe_id":"...\|null","audio_base64":"...","audio_mime":"audio/mpeg"}` |

Audio uploads: `m4a`, `wav`, `webm`, `mp3`, ≤10 MB.

Errors: `{"detail":"plain message the app can show"}` with 400, 404, 413, 429 or 502 (ILMU failed). Never leak keys or stack traces.

If TTS fails, still return the answer with `audio_base64: null`.

## Config (env)

| Name | Default |
|---|---|
| `ILMU_API_KEY` | none (required for real calls) |
| `ILMU_BASE_URL` | `https://api.ilmu.ai/v1` |
| `MODEL_VISION` / `MODEL_CHAT` / `MODEL_ASR` / `MODEL_TTS` | `ilmu-vision-v1.3` / `ilmu-v3.1` / `ilmu-asr-v4.2` / `ilmu-tts-v2.1` |
| `STORE` | `local` |
| `GCP_PROJECT` | `sfws-jbh-ilmu-workspace-26` |
| `GCS_BUCKET` | `sfws-jbh-ilmu-workspace-26-scans` |
| `ALLOWED_ORIGINS` | `http://localhost:8081,https://nathanyap17.github.io` |

## Public-URL protection

The API is unauthenticated and spends real ILMU credit: per-IP rate limit on the three POST routes, size limits above, no delete or bulk-write routes. The scans bucket stays private; images are served only through the API.
