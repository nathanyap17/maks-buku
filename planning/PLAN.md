# PLAN

Strategy: **core loop first**. A working scan → clarify → ask → vault on a public URL beats a wider unfinished build (Working Product 40%, Real-World Usefulness 30%).

## Timeline (MYT)

| When | Stage |
|---|---|
| Mon 11:00–12:00 | 0. Setup (CC) |
| Mon 12:00–15:00 | 1. Backend |
| Mon 15:00–18:00 | 2. App (web first, then phone) |
| Mon 18:00–19:00 | 3. First deploy |
| Mon 19:00–20:00 | 4. APK |
| Mon 20:00–22:00 | 5. Session with Mak (real user) |
| Mon 22:00–00:00 | 6. Fix what Mak hit. **Feature freeze at 00:00** |
| Tue 07:00–10:30 | 7. Video, README, proof pack |
| Tue by 11:00 | Submit on hackathon.ilmu.ai |

## Stage 0: Setup (CC)

- [x] Repo layout, Expo SDK 57 app, backend skeleton with `/health`
- [x] Google Cloud APIs, Firestore, bucket, service account, empty secret
- [ ] Nathan: ILMU key in `backend/.env`, run `scripts/set-ilmu-key.ps1`
- [ ] Nathan: `check_ilmu.py` passes

## Stage 1: Backend (ILMUcode)

1. `ilmu.py`: one thin client for chat, vision, ASR, TTS (see `ILMU_API.md`).
2. Store interface with `STORE=local` (JSON files in `backend/.data/`) and `STORE=gcp` (Firestore + bucket). Build local first.
3. LangGraph ingest graph: vision transcription → structure to JSON → ambiguity audit (≤3 questions).
4. Clarify: ASR → patch only the targeted field → `provenance: voice_confirmed`.
5. Ask: ASR → answer from the stored recipes passed as context (no vector search yet) → 1–2 sentences → TTS.
6. All endpoints in `API_CONTRACT.md`, with upload limits and per-IP rate limit.

**Done when:** pytest passes with ILMU mocked, and one real run of scan → clarify → ask works locally on a real handwritten page.

## Stage 2: App (ILMUcode)

1. Two tabs: **Cook & Ask** (big mic, spoken answer, recipe list and detail) and **Scan Page** (camera or file pick, progress, Quick Check questions answered by voice).
2. Recipe detail doubles as the family vault: provenance badges, toggle to see the original page.
3. Design tokens from `MASTER_SHEET.md` §3.2; body text ≥18px; `tabular-nums` on quantities.
4. Wake lock on Cook & Ask; cache last recipe list in AsyncStorage.
5. API base URL from `EXPO_PUBLIC_API_URL`.
6. Use `expo-image-picker` for photos (works on web and Android). Recording on web produces `webm`, on Android `m4a`.

**Done when:** `tsc` passes and the full loop works in a browser against the local backend.

## Stage 3: Deploy (CC, with Nathan's approval)

Backend to Cloud Run (`min-instances=1`, `max-instances=2`), web build to `docs/`, enable GitHub Pages.
**Done when:** the Pages URL completes scan → ask on a phone browser with no CORS errors.

## Stage 4: APK (ILMUcode builds, CC publishes)

`npx expo prebuild --platform android`, then `gradlew assembleRelease` with `EXPO_PUBLIC_API_URL` set to Cloud Run.
Windows path-length errors: copy `mobile/` to `C:\mb` and build there. CC attaches the APK to a GitHub Release.
**Done when:** installed on a real phone, camera and mic work.

## Stage 5: Mak session (Nathan)

- [ ] Explain the hackathon and get consent **before** recording or filming
- [ ] Scan 6–8 real pages, answer ≥3 Quick Check questions by voice
- [ ] Film a stove-side question and a short statement
- [ ] Mak agrees to these recipes being visible on a public URL
- [ ] Note every point of friction in `HANDOFF.md`

## Stage 6: Fix (CC proposes here, ILMUcode implements)

_(filled after testing)_

## Stage 7: Submission (Nathan, CC assists)

- [ ] README: live URL, architecture, models used, APK steps, third-party credits, "Built with ILMUcode for the ILMUcode: Jom Bina Hackathon"
- [ ] Video ≤ 1:55 (script: guidebook §4, edited to match what was built)
- [ ] Proof of real use; blur personal details
- [ ] Incognito smoke test, then submit, screenshot confirmation
- [ ] Keep live until 14 Dec (January 2027 if Top 10), then lower `min-instances`

## Stretch (only if stage 5 is done)

Ordered: `ilmu-embedding-v1` retrieval with `voice_confirmed` boost → streaming TTS → visual polish → landing section.

## Claims to verify before using them

- "RM 0.053 per cycle", "under 2.5 s", "under 3 s lookup": measure first or drop.
- "vLLM / PagedAttention / sovereign hosting": not verifiable from this project; leave out.
- "Vector search / hybrid RAG": only if the stretch item ships.
- The backend and database run on Google Cloud, so do not say data stays on Malaysian sovereign infrastructure.
