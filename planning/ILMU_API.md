# ILMU API notes (read from docs.ilmu.ai on 7 Dec 2026)

OpenAI-compatible. Base `https://api.ilmu.ai/v1`, header `Authorization: Bearer $ILMU_API_KEY`.

| Use | Model | Endpoint | Notes |
|---|---|---|---|
| Handwriting → text | `ilmu-vision-v1.3` | `/chat/completions` | Image as `{"type":"image_url","image_url":{"url":"data:image/jpeg;base64,..."}}`. **No `json_object`, no tools**: ask for plain text. |
| Structure, audit, answer | `ilmu-v3.1` (`ilmu-mini-v3.3` is cheaper) | `/chat/completions` | `response_format` `json_object` or `json_schema`. System prompt must mention JSON. Strip code fences before parsing. |
| Speech → text | `ilmu-asr-v4.2` | `/audio/transcriptions` | Mandarin, English, Malay, including mixed in one sentence. Send no `language`: ours is mixed. multipart `file`, `model`, optional `language`, `prompt` (put dish and ingredient words here). m4a, wav, webm, mp3. |
| Text → speech | `ilmu-tts-v2.1` | `/audio/speech` | `input`, `voice` (`voice_1`..`voice_5`), `language` (`auto` covers Malay, English and Mandarin; also `ms`, `en`, `zh`, `id`, `yue` for Cantonese), `response_format: mp3`. Returns bytes. |
| Web search | `ilmu-glm-5.3-flash` | `https://api.ilmu.ai/anthropic/v1/messages` | Anthropic format with tool `{"type":"web_search_20250305","name":"web_search"}`. Real links are in the `web_search_tool_result` blocks; check the reply against them. `ilmu-v3.1` never searches. RM 0.04 per search plus tokens. The query goes to a search provider. |
| Embeddings (stretch) | `ilmu-embedding-v1` | `/embeddings` | 4096 dimensions. |

Limits: 60 requests/min per model. 429 `rate_limit.exceeded`: wait `Retry-After`. 402 `billing.no_allocation`: balance empty.

PAYG price (RM): v3.1 4.00 in / 16.00 out per 1M tokens; vision 1.60 / 4.80; mini 0.20 / 1.20; ASR 0.0002 per second; TTS 0.08 per 1,000 characters.

Downscale photos to about 2000px on the long side before sending.

Source: https://docs.ilmu.ai/llms.txt
