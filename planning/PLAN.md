# PLAN

**The product is the Android app (APK). It talks to the API on Cloud Run. GitHub Pages hosts the landing page with the APK download.** (Clarified by Nathan, 7 Dec 16:50.)

Strategy: **core loop first**. A working scan → clarify → ask → vault beats a wider unfinished build (Working Product 40%, Real-World Usefulness 30%).

## Timeline (MYT)

| When | Stage |
|---|---|
| Mon 11:00–12:00 | 0. Setup (CC) |
| Mon 12:00–15:00 | 1. Backend |
| Mon 15:00–16:00 | 2. App screens, checked in a browser |
| Mon 16:20 | 3. API live on Cloud Run (done) |
| Mon 17:00–18:30 | **4. First APK on a real phone** |
| Mon 18:30–20:00 | 2b. Reach features, second APK |
| Mon 20:00–22:00 | 5. Session with Mak (real user) |
| Mon 22:00–00:00 | 6. Fix what Mak hit. **Feature freeze at 00:00** |
| Tue 07:00–10:30 | 7. Video, README, proof pack |
| Tue by 11:00 | Submit on hackathon.ilmu.ai |

## Stage 0: Setup (CC)

- [x] Repo layout, Expo SDK 57 app, backend skeleton with `/health`
- [x] Google Cloud APIs, Firestore, bucket, service account, empty secret
- [x] ILMU key in `backend/.env` and Secret Manager (version 1)
- [x] `check_ilmu.py` passes: chat, TTS, ASR, vision (printed text only; handwriting untested). Chat replies can start with a newline, so strip them.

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

## Stage 2b: Reach features (ILMUcode, only after the first APK works on a phone)

Approved by Nathan on 7 Dec. Log one handoff entry when done.

1. **Labels.** Done by CC on 7 Dec: the real user is Nathan's mother, who speaks Mandarin and English, so all app text is English with Simplified Chinese in `mobile/src/strings.ts`. This replaces the Bahasa Melayu plan. On 8 Dec Malay was added as a third display language.
2. **Explore: search and cuisine filter.** Done by CC on 7 Dec. Filter on the phone over title, tags and ingredient names; no new endpoint. The structure prompt already puts one cuisine first in `tags`: `Chinese`, `Malay`, `Indian`, `Nyonya`, `Sabah`, `Sarawak`, `Other`. Show those as filter chips with Chinese labels. No data model change.
3. **Share a recipe.** Done by CC on 7 Dec, as a card with a public link or a picture. First idea: a button on recipe detail that opens the Android share sheet (React Native `Share`) with the recipe as readable text: title, ingredients, steps, then the landing page link. The receiver can read it in WhatsApp without installing anything.
4. **Landing page.** Done by CC on 7 Dec at Nathan's request (`landing/`), with a hardcoded prototype at `/app/`. Do not rebuild it. New app features should keep working in the prototype (`mobile/src/demo.ts`).

**Done when:** `tsc` and pytest pass; on the phone, search and a cuisine chip narrow the list and a recipe can be shared to WhatsApp.

## Stage 3: Deploy (CC, with Nathan's approval)

- [x] API on Cloud Run: https://maks-buku-api-253345532556.asia-southeast1.run.app
- [x] GitHub Pages enabled
- [x] Publish the APK as a GitHub Release, then the landing page (root) and the hardcoded prototype (`/app/`), built by `scripts/build-web.ps1`

## Stage 4: APK (ILMUcode builds, CC publishes). TOP PRIORITY

First fix item E (Android uploads, see `HANDOFF.md`); without it scan and voice fail in the APK.
`npx expo prebuild --platform android`, then `gradlew assembleRelease` with `EXPO_PUBLIC_API_URL=https://maks-buku-api-253345532556.asia-southeast1.run.app` set in the same shell. Without it the APK calls `localhost` and nothing works. **Gradle does not notice a changed address or flag:** delete `%TEMP%\metro-cache` and run `gradlew :app:createBundleReleaseJsAndAssets --rerun :app:assembleRelease`, then check the address is inside the bundle.
Smoke build on 7 Dec succeeded in place (empty app, arm64 only, `-PreactNativeArchitectures=arm64-v8a`, about 3 min). If adding libraries causes Windows path-length errors: map a short drive (`subst M: <repo>`) and build in `M:\mobile\android`. This is now needed. After `prebuild --clean`, first run `gradlew generateCodegenArtifactsFromSchema` from the normal path, or the two drives clash. Close the emulator first: the compiler runs out of memory beside it. CC attaches it to a GitHub Release as `maks-buku.apk`.
**Done when:** on a real phone over mobile data: take a photo and scan it, answer a Quick Check by voice, ask by voice and hear the reply.

## Stage 5: Mak session (Nathan)

- [ ] Explain the hackathon and get consent **before** recording or filming
- [ ] Scan 6–8 real pages, answer ≥3 Quick Check questions by voice
- [ ] Film a stove-side question and a short statement
- [ ] Mak agrees to these recipes being visible on a public URL
- [ ] Note every point of friction in `HANDOFF.md`

## Stage 6: Fix (CC proposes here, ILMUcode implements)

_(filled after testing)_

## Stage 7: Submission (Nathan, CC assists)

- [x] README: landing page, APK download, architecture, models used, APK steps, third-party credits, "Built with ILMUcode for the ILMUcode: Jom Bina Hackathon"
- [ ] Video ≤ 1:55 (script: guidebook §4, edited to match what was built)
- [ ] Proof of real use; blur personal details
- [ ] Incognito smoke test, then submit, screenshot confirmation
- [ ] Keep live until 14 Dec (January 2027 if Top 10), then lower `min-instances`

## Stretch (only if stage 5 is done)

Ordered: `ilmu-embedding-v1` retrieval with `voice_confirmed` boost → streaming TTS → visual polish.

## Claims to verify before using them

- "RM 0.053 per cycle", "under 2.5 s", "under 3 s lookup": measure first or drop.
- "vLLM / PagedAttention / sovereign hosting": not verifiable from this project; leave out.
- "Vector search / hybrid RAG": only if the stretch item ships.
- The backend and database run on Google Cloud, so do not say data stays on Malaysian sovereign infrastructure.
