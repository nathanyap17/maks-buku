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
  "created_at": "ISO-8601",
  "kitchen_id": "",                 // "" = saved by an app without kitchens: visible to everyone
  "dish": "noodles",                // drawing name, see backend/app/dishes.json
  "photo": "",                      // "" = show the drawing; otherwise changes with every new photo of the dish
  "from_name": "",                  // whose kitchen it was copied from
  "sources": ["https://..."],       // websites an adapted version borrowed from
  "share_id": "", "share_style": "market", "share_message": "",   // style: market | picnic | night
  "mine": true, "kitchen_name": ""  // added to responses: is it yours, and which friend's it is
}
// provenance: "handwritten" | "voice_confirmed" | "edited" | "online"
// avatar: drawing used as profile picture, "" = the mum from the logo. photo: "" = show the avatar
Kitchen { "id", "name", "avatar", "photo", "code", "friends": [{ "id", "name", "avatar", "photo" }] }
```

## Kitchens

One per phone, no sign-up. `POST /api/kitchens` returns a secret `key` once; the app keeps it and sends it as `X-Kitchen-Key`. The server stores only its sha256. Recipes are visible to their kitchen and its friends. Without a key, only recipes with an empty `kitchen_id` are visible. Losing the phone's key loses access to the book.

## Endpoints

| Method, path | Request | Response |
|---|---|---|
| `GET /health` | | `{"status":"ok","ilmu_configured":bool,"store":"local\|gcp"}` |
| `GET /api/recipes` | | `{"recipes":[Recipe]}` newest first |
| `GET /api/recipes/{id}` | | `Recipe` |
| `GET /api/recipes/{id}/image` | | original page image bytes |
| `GET /api/recipes/{id}/photo` | | photo of the dish, for anyone who can see the recipe |
| `PUT`, `DELETE /api/recipes/{id}/photo` | multipart `image` (same limits as scan); own recipes only | `Recipe` |
| `POST /api/recipes/scan` | multipart `image` (jpeg/png/webp, ≤8 MB) | `Recipe` |
| `POST /api/recipes/{id}/clarify` | multipart `question_id` + `audio` **or** `text` | `{"transcript":"...","recipe":Recipe}` |
| `POST /api/recipes/ask` | multipart `audio` **or** `text`, optional `recipe_id` | `{"transcript":"...","answer":"...","recipe_id":"...\|null","audio_base64":"...","audio_mime":"audio/mpeg"}` |
| `POST /api/scout` | multipart `recipe_id` **or** `dish`, optional `text` or `audio` (the wish), `lang` (`both`, `en`, `zh`, `ms`) | `{"dish","wish","summary","queries":[],"versions":[{"url","site","title","style","facts":[],"differences":[{"topic","mine","theirs","effect","change"}]}]}` |
| `POST /api/recipes/{id}/adapt` | `{"changes":["..."]}` (1 to 8) | `Recipe` preview, not saved |
| `POST /api/recipes/{id}/versions` | edited recipe + `sources` | the new `Recipe`; the original is untouched |
| `PUT /api/recipes/{id}` | `{title, tags, dish, ingredients, steps}`; a line with an empty `id` is new | `Recipe`; changed lines become `edited` |
| `DELETE /api/recipes/{id}` | own recipes only | |
| `POST /api/recipes/copy` | `{"recipe_id"}` or `{"share_id"}` | the copy in your book, with its own copy of the dish photo. An old-app recipe is moved, not copied |
| `POST`, `DELETE /api/recipes/{id}/share` | `{"style","message"}` | `{"url","recipe"}`; delete ends the link |
| `GET /api/shared/{share_id}` | | public fields only: no notes, no page photo. The dish photo is at `/r/{share_id}/photo` while the recipe is shared |
| `POST /api/kitchens`, `GET`/`PUT /api/kitchens/me` | `{"name"}`; `PUT` also takes `avatar`, which replaces a photo | `{"key","kitchen"}`, then `Kitchen` |
| `PUT /api/kitchens/me/photo` | multipart `image` | `Kitchen`. Cropped to a 512 px square |
| `GET /api/kitchens/{id}/photo` | | profile photo, for that kitchen and its friends only |
| `POST /api/kitchens/me/friends` | `{"code"}` | `Kitchen`. Joining works both ways, 20 friends at most |
| `DELETE /api/kitchens/me/friends/{id}` | | `Kitchen` with a new code |

Web pages for people without the app: `GET /r/{share_id}`, `GET /join/{code}` and their preview picture `GET /card.png`.

Audio uploads: `m4a`, `wav`, `webm`, `mp3`, ≤10 MB.

Errors: `{"detail":"plain message the app can show"}` with 400, 401, 403, 404, 413, 422, 429 or 502 (ILMU failed). With the header `X-Lang: ms` the message is in Malay (`backend/app/malay.py`). Never leak keys or stack traces.

If TTS fails, still return the answer with `audio_base64: null`.

## Config (env)

| Name | Default |
|---|---|
| `ILMU_API_KEY` | none (required for real calls) |
| `ILMU_BASE_URL` | `https://api.ilmu.ai/v1` |
| `MODEL_VISION` / `MODEL_CHAT` / `MODEL_ASR` / `MODEL_TTS` | `ilmu-vision-v1.3` / `ilmu-v3.1` / `ilmu-asr-v4.2` / `ilmu-tts-v2.1` |
| `MODEL_REPAIR` | `ilmu-glm-5.3` (misheard words in mixed speech, see `backend/app/speech.py`) |
| `STORE` | `local` |
| `GCP_PROJECT` | `sfws-jbh-ilmu-workspace-26` |
| `GCS_BUCKET` | `sfws-jbh-ilmu-workspace-26-scans` |
| `ALLOWED_ORIGINS` | `http://localhost:8081,https://nathanyap17.github.io` |

## Public-URL protection

Anyone can create a kitchen, and calls spend real ILMU credit: every writing route has a per-IP rate limit (web search: 3 a minute), with the size limits above. Only a recipe's own kitchen can edit, delete or share it. The scans bucket stays private; images are served only through the API.
