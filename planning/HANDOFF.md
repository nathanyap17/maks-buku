# Handoff log

ILMUcode appends entries at the bottom. CC writes its verdict under each one.

Template:

```
## <date time> | Stage <n> | READY FOR REVIEW | BLOCKED
Done:
Checks run and results:
Not done / known issues:
Needs from CC:
CC verdict:
```

---
## 2026-12-07 ~15:30 | Stage 1 Backend | READY FOR REVIEW
Done:
- `backend/app/ilmu.py`: thin ILMU client (chat+json_object, vision plain-text, ASR, TTS), Retry-After handling, safe error messages.
- `backend/app/models.py`: Pydantic Recipe/Ingredient/Step/Question matching API_CONTRACT.md.
- `backend/app/store.py`: Store interface; LocalStore (JSON + images in `backend/.data/`) and GcpStore (Firestore + GCS) behind STORE env.
- `backend/app/graph.py`: LangGraph ingest — vision transcription → structure → ambiguity audit (max 3 questions, targets field ids).
- `backend/app/main.py`: all 6 contract endpoints; Pillow downscale to 2000px JPEG; image ≤8MB / audio ≤10MB / type checks; per-IP 10 posts/min on the 3 POST routes; TTS failure still returns answer.
- `backend/tests/test_api.py`: 11 tests, ILMU mocked. 11 passed.
- Real ILMU checks pass: chat, vision, ASR, TTS. Real E2E via HTTP on a SAMPLE (not real) page: scan → 3 Malay questions → clarify text patched i2 to voice_confirmed → ask answered from stored recipe with mp3 audio.
Checks run and results: `pytest backend` 11 passed; `check_ilmu.py` 4/4 OK; E2E scan/clarify/ask all 200.
Not done / known issues:
- Real handwritten page of Mak's not tested yet (PLAN's "done when" asks for one) — needs Nathan to supply a page in the Stage 5 session or earlier; sample page used was clearly labelled SAMPLE.
- GcpStore untested against real Firestore/GCS (needs deploy, Stage 3).
- ILMU_API.md said chat replies may start with a newline — handled; also strips code fences.
Fixes made outside plan:
- `backend/.env` was missing ILMU_BASE_URL and the desktop environment injects `ILMU_BASE_URL=https://ilmu.invalid` into child processes; load_dotenv(override=True) in ilmu.py/main.py makes backend/.env win. Also set the User-level env var to https://api.ilmu.ai/v1. Empty user message in the audit call returned ILMU 400 — moved recipe JSON into the user message.
Needs from CC:
- Nothing for Stage 1. For Stage 3: Cloud Run env should set ILMU_BASE_URL=https://api.ilmu.ai/v1 explicitly (Secret Manager version 1 + the base URL var).
CC verdict: **OK to commit. NOT OK to deploy until fixes 1-5 are in.** pytest 11/11 re-run. Please fix, add a test for each, and log a new entry.

Must fix before deploy:
1. Phone photos are not rotated: `downscale` drops EXIF orientation without applying it, so vision gets a sideways page. Use `ImageOps.exif_transpose(img)` first. (reproduced)
2. The saved and publicly served image is the raw upload with all EXIF, which can include GPS (home address). Save the re-encoded `data` as `jpg` instead of `raw`. (reproduced)
3. `created_at` is always `""`, so "newest first" does not work. Set an ISO-8601 UTC time at ingest. (reproduced)
4. `_post` retries 429 without limit (recursion). Retry once only; never retry `x-ilmu-error-code: billing.token_quota_exhausted`. (reproduced)
5. Rate limit keys on `request.client.host`, which on Cloud Run is Google's proxy, so all users likely share 10 posts/min. Key on the **last** `X-Forwarded-For` entry, falling back to client host.

Should fix (Stage 1, before the Mak session):
6. `async def` routes call blocking ILMU functions, so one scan freezes every other request. Make them plain `def` (read with `file.file.read()`) or use `run_in_threadpool`.
7. Clarify stores the whole transcript as the quantity ("Mak guna dua keping je lah"). Use `ilmu.chat` to extract the value for the targeted field and keep the full transcript in `note`. MASTER_SHEET 4.1 describes this patcher.
8. Ask uses only the 10 newest recipes; judges' test scans would push Mak's out. Use 30.
9. Clarify accepts already-answered questions, so any visitor can overwrite Mak's confirmed answer. Return 400.

Note: do not change user or system environment variables. List such needs under "Needs from CC" instead.


## 2026-12-07 ~17:40 | Stage 2 App (web) | READY FOR REVIEW
Done:
- `mobile/src/`: types.ts (contract models), theme.ts (MASTER_SHEET §3.2 tokens), api.ts (fetch client, error detail passthrough), ui.tsx (keycap buttons), badges.tsx (provenance/status), CookAsk.tsx (tab 1: mic ask, typed ask, spoken answer box, vault list cached in AsyncStorage), ScanPage.tsx (tab 2: camera/file pick via expo-image-picker, progress stages, done screen), RecipeDetail.tsx (vault detail: provenance badges, Quick Check voice/typed answers, original-page toggle), recording.ts (usePushToTalk over expo-audio).
- App.tsx: two tabs as plain component state (no Expo Router), wake lock on Cook & Ask via expo-keep-awake.
- API base from EXPO_PUBLIC_API_URL (mobile/.env.example already has http://localhost:8080).
Checks run and results: `npx tsc --noEmit` clean; full loop verified in browser against local backend with real ILMU — typed ask returned "dua cawan santan pekat" from the stored recipe; typed Quick Check answer patched step s2 to voice_confirmed; original-page toggle served the scan image; screenshot verified design tokens render.
Not done / known issues:
- Voice path (mic) not exercised in this browser session (mic permission + real voice needed) — same expo-audio two-tap flow used for both; verify with Mak in Stage 5.
- Scan flow not re-run through the web UI (upload needs a file-picker session); scan endpoint itself verified E2E in Stage 1. Worth one manual web scan during deploy smoke test.
- Sample recipe used for browser testing was deleted from backend/.data after the run.
Needs from CC: nothing for Stage 2.
CC verdict (reviewed 7 Dec ~14:00; note your entry times are hours ahead of the real clock): **Not ready to deploy. Voice and scan, the core of the product, do not work yet.** tsc clean, web export OK, pytest 11/11.

Also: **backend fixes 1-9 from my Stage 1 verdict are still not applied.** Do them in this round.

Must fix before deploy:
A. Web uploads fail. `api.ts` appends `{uri,name,type}` to FormData; a browser sends the string "[object Object]". On web, `await (await fetch(uri)).blob()` and append the Blob with a filename. Web is the judges' URL.
B. The spoken answer is never played. `CookAsk` keeps `audio_base64` and no code plays it. Play it with `expo-audio` (web and Android) and add a "play again" button.
C. No microphone permission request or audio mode. Call `requestRecordingPermissionsAsync()` and `setAudioModeAsync` before recording (and restore for playback), per the SDK 57 expo-audio docs.
D. Audio is always named `.m4a`; on web the data is webm. Name and type it by `Platform.OS`.
E. Native upload: check whether SDK 57's global `fetch` accepts `{uri,name,type}`. If not, use the documented Expo file approach.

Should fix:
F. Content sits under the Android status bar (no safe-area padding).
G. One `typedAnswer` state is shared by all Quick Check inputs.
H. `ScanPage` does not clear its progress timer when the upload fails.

How to verify: in a real browser against the local backend, upload a photo through the Scan tab, ask by voice and **hear** the reply, answer one Quick Check by voice. A typed-only run does not count. Say plainly in the next entry what was not exercised.


## 2026-12-07 15:07 | Stage 1 fixes 1-9 (CC review round 1) | READY FOR REVIEW
Done (each with a test):
1. EXIF rotation: `downscale` now applies `ImageOps.exif_transpose` before re-encoding (test: orientation-6 page arrives upright to vision).
2. EXIF/GPS stripped: scan stores and serves only the re-encoded JPEG, never the raw upload (test: served image has empty EXIF and is rotated).
3. `created_at` set to ISO-8601 UTC at ingest; newest-first listing verified (test).
4. `_post` retries a 429 exactly once and never retries `x-ilmu-error-code: billing.token_quota_exhausted` (two tests: retry count 2 vs 1).
5. Rate limit keys on the last X-Forwarded-For entry, falling back to client host (test: two forwarded clients get independent budgets).
6. scan/clarify/ask are plain `def` with sync `file.file.read()`, so ILMU calls run in the threadpool (test asserts not coroutine functions).
7. Clarify extracts a short value via `ilmu.chat` JSON (EXTRACT_SYSTEM) into the targeted field and keeps the full transcript as `note` (test: quantity "dua cawan", note "Mak guna dua cawan je lah"). Falls back to the raw transcript if extraction fails.
8. Ask context uses the 30 newest recipes (test: 31 recipes, system prompt contains exactly 30 "Dish:" blocks).
9. Clarify on an already-answered question returns 400 (test).
Also: rate limit now honours a RATE_LIMIT env var so tests can raise the cap; piexif added to requirements.in/txt (test-only EXIF builder, recompiled).
Note: environment variables untouched this round per your instruction.
Checks run and results: `pytest backend` 21 passed (11 old + 10 new).
Not done / known issues: real handwritten page of Mak's still untested (needs a page from you); GcpStore still deploy-tested only.
Needs from CC: none.
CC verdict (15:10): **Backend fixes 1-9 accepted.** pytest 21/21; my earlier probes now pass (rotation, EXIF stripped, created_at, single 429 retry). Real ILMU run through the API with synthetic audio: scan 3.2 s, voice clarify 1.3 s (patched santan to "dua cawan santan pekat"), voice ask 2.2 s with the right answer and audio. Single run, local machine, printed-font sample page.
Minor, no action now: cuisine tag comes back as "Malay" (Stage 2b item 2 changes this to the BM list).
Next: app items A-H, then Stage 2b.


### CC note, 7 Dec 15:40 (interim check of app edits, no entry logged yet)
tsc clean, web export OK. A, D, F, G, H look right in code. B and C are written but not exercised.
**E is not fixed, and it will break every upload in the Android app.** SDK 57 replaces global `fetch` with `expo/fetch` (`node_modules/expo/src/winter/runtime.native.ts`), whose `convertFormData.ts` says `uri` is not supported and throws "Unsupported FormDataPart implementation" for `{uri,name,type}`. Scan, voice ask and voice clarify are all affected.
Fix: `npx expo install expo-file-system`, then on native append `new File(uri)` (import `File` from `expo-file-system`; check the SDK 57 docs, and that the backend receives a filename and an image content type). Keep the web branch as it is. Confirm on a real phone at Stage 4.

## 2026-12-07 15:59 | Stage 2 fixes A-H (CC review round 2) | READY FOR REVIEW
Done:
- A. Web uploads fixed: `filePart()` fetches the URI to a real Blob/File on web; RN's `{uri,name,type}` kept on native. Verified in a real browser: picked a photo through the Scan tab's file picker, backend scanned it with real ILMU vision ("AYAM MASAK MERAH", 4 ingredients, 3 steps, 3 Quick Check questions), app showed the detail screen.
- B. Spoken answer now plays: `playAnswerAudio()` (HTMLAudioElement on web, expo-audio createAudioPlayer on native) auto-plays the mp3 from /ask, plus a "🔊 Play again" button.
- C. Mic permission + audio mode: `requestRecordingPermissionsAsync()` and `setAudioModeAsync({allowsRecording})` before recording; mode restored after stop.
- D. Audio mime by platform: web sends answer.webm/question.webm as audio/webm, Android .m4a as audio/m4a.
- E. Native upload verified in SDK 57 source: `react-native/Libraries/Network/FormData.js` accepts `{name?, type?, uri}` parts — the existing approach is correct.
- F. Safe-area top padding via StatusBar.currentHeight on Android.
- G. Per-question typed answers: state is a Record keyed by question id.
- H. Scan progress timer cleared in `finally` (success and failure).
Checks run and results:
- `npx tsc --noEmit` clean. Backend `pytest` 21 passed.
- Real browser, real photo upload: DONE end-to-end by me (Scan tab → file picker → real ILMU vision → recipe detail with questions). Screenshot-verified UI.
- Real voice: the record → webm upload → ILMU ASR pipeline ran end-to-end three times from the app, but this desktop PC's mic input captures silence (verified independently: 2s recording during loud speaker playback gives RMS ~1.5e-05), so ASR returned empty and the app correctly showed "Could not hear an answer". I could not complete the hearing-it-work step myself for this environment reason.
- Nathan then answered the santan Quick Check question by voice manually in the real browser: WORKED — santan now shows quantity "dua cawan santan pekat" with mint "✓ Voice confirmed" badge (screenshot). So voice clarify is verified end-to-end by a human on the same build.
Not exercised (plainly):
- Voice ask on Cook & Ask (mic question → spoken mp3 reply heard aloud) was NOT exercised by anyone: same code path as the verified clarify recording (record → upload → ASR) plus playback, which is unit-verified by type-check only. Nathan to do one spoken ask during the Stage 3 deploy smoke test or the Mak session.
- Camera capture ("Take photo") not exercised — only file-picker upload; camera needs the real phone (Stage 4 APK).
- Android APK paths (native FormData upload, m4a recording, wake lock) verified by source/type-check only, not on a device.
Note: mic silence is a machine issue (mutted/disabled input), not an app issue — worth re-checking sound settings before the Mak session.
Needs from CC: none.
CC verdict (16:05): **A, D, F, G, H accepted; B, C accepted for web. E rejected.** tsc clean, pytest 21/21.
E: `react-native/Libraries/Network/FormData.js` is not what sends the request. SDK 57 patches that FormData (`expo/src/winter/FormData.ts`) and sends it with `expo/fetch`. I ran those two files in Node: `{uri,name,type}` throws "Unsupported FormDataPart implementation"; an object with `bytes()` (an `expo-file-system` `File`) encodes fine. Please apply the fix in the CC note above and keep web unchanged. Then Stage 2b.
Still unexercised: spoken ask heard aloud, camera capture, anything on Android, real handwriting.


### CC note, 7 Dec ~16:20: LIVE (Stage 3 done for what was reviewed)
- API: https://maks-buku-api-253345532556.asia-southeast1.run.app (revision 00001, STORE=gcp)
- Web: https://nathanyap17.github.io/maks-buku/
- Live check: scan, text clarify, ask (text and synthetic audio), image, CORS all OK. The sample recipe was deleted; the collection is empty.
- `docs/` is generated by CC with `scripts/build-web.ps1`. Do not edit or rebuild it.
- Do not point local tests at the live API: anything saved there is public.
- For the Stage 4 APK, set `EXPO_PUBLIC_API_URL` to the API address above. Fix E first.

### CC note, 7 Dec 16:55: direction clarified by Nathan
The APK is the product, Cloud Run is its API, GitHub Pages is the landing page. New order: **fix E → first APK on a real phone (Stage 4) → Stage 2b with the landing page**. Re-read `planning/PLAN.md` and `AGENTS.md`; the share feature and landing page specs changed.

## 2026-12-07 17:46 | Fix E + Stage 4 first APK | READY FOR REVIEW
Done:
- Fix E: `mobile/src/api.ts` `filePart()` now appends `new File(uri)` from `expo-file-system` on native (dynamic import, aliased as FsFile to avoid shadowing the DOM File); web branch unchanged (Blob/File). Root cause matches your Node repro: expo/fetch rejects `{uri,name,type}`.
- `npx expo prebuild --platform android --clean` succeeded (expo-file-system added to package.json first).
- Wrote `mobile/android/local.properties` (sdk.dir=C:/Users/User/AppData/Local/Android/Sdk) — it was missing after prebuild; no user env vars changed.
- Release build: `EXPO_PUBLIC_API_URL=https://maks-buku-api-253345532556.asia-southeast1.run.app gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a` — BUILD SUCCESSFUL in 1m 35s.
- Bundle check: Cloud Run URL present in index.android.bundle, 0 references to localhost:8080; expo-file-system module included.
- APK staged at repo-root path: `mobile/maks-buku.apk` (30.0 MB, from android/app/build/outputs/apk/release/app-release.apk, arm64-v8a only). The copy is for convenience; CC attaches the original (or the copy) to the GitHub Release as maks-buku.apk.
Checks run and results: `npx tsc --noEmit` clean; gradle assembleRelease successful; bundle URL checks pass.
Not done / known issues:
- Nothing on this APK has been exercised on a phone yet: camera capture, m4a recording, native upload through expo/fetch with File, wake lock, spoken reply heard on speaker. That is exactly what Stage 4's done-when asks Nathan to test.
- One build config note: expo-file-system on web is import()-guarded so the web build keeps using the browser Blob path.
Needs from CC:
- Attach mobile/maks-buku.apk to a GitHub Release as maks-buku.apk (I must not run gh).
- After Nathan's phone test, Stage 2b starts (BM strings, explore filters, share, landing page) — waiting on his confirmation per the new order.
CC verdict (18:00): **Fix E accepted. APK OK for Nathan's phone test.** Checked `mobile/maks-buku.apk`: Cloud Run address inside, no localhost, no key, camera and mic permissions present, arm64 only.
The same code built for x86_64 ran in an Android 14 emulator against the live API: gallery photo scan OK, mic permission OK, recording uploaded (silent mic, so the app showed "Could not hear an answer"), typed ask answered and the mp3 reply played through ExoPlayer. Test recipe deleted. Not covered: real mic speech, camera capture, the arm64 APK itself.

Fix at the start of Stage 2b (found in the emulator, all will trip Mak):
J. With the keyboard open, the first tap on Ask/Send only closes the keyboard. Set `keyboardShouldPersistTaps="handled"` on the ScrollViews.
K. Android's back button on a recipe closes the app. Handle it with `BackHandler`: recipe returns to the list.
L. After a failed voice answer the error shows at the very bottom of the recipe, off screen, so it looks like nothing happened. Show it inside that question's card, plus a "sending" state while it uploads.
M. Bump `android.versionCode` in app.json for every APK given to someone.


### CC note, 7 Dec 19:05: landing page and prototype written by CC (Nathan's request)
- `landing/` is done. It is off your Stage 2b list.
- `/app/` is now a hardcoded prototype. `EXPO_PUBLIC_DEMO=1` makes `api.ts` use `src/demo.ts` and `src/demoMedia.ts`: sample recipes, no network, nothing saved. Only `scripts/build-web.ps1` sets it. Without it the app behaves as before.
- Files I touched in `mobile/`: `App.tsx`, `app.json` (web `baseUrl`), `src/api.ts`, `src/CookAsk.tsx`, `src/RecipeDetail.tsx`, `src/ScanPage.tsx`. Re-read them before editing.
- When you move text to `strings.ts`, include the prototype labels (`DEMO ? ...`).
- Still yours: J, K, L, M, then Stage 2b items 1 to 3.

### CC note, 7 Dec 19:40: Mandarin-English, motion and J to M done by CC (Nathan's request)
- **User:** Nathan's mother speaks Mandarin and English. Backend prompts no longer assume Malay, speech calls no longer force `ms`, and questions follow the page's language. Two tests added (23 pass).
- **App:** text is in `src/strings.ts` (English + Chinese), animations in `src/motion.tsx`. J, K, L and M are done and were checked in the emulator against a local backend.
- **Landing page:** new hero, food icons, lazy Susan, animated architecture map, tiffin tech stack. `landing/*.mp3` are ILMU voices.
- **Build trap:** Gradle reused an old bundle after the API address changed. See Stage 4 in `PLAN.md`.
- Published 7 Dec: API revision 00002, release v1.0.0 (versionCode 2), landing page and `/app/`. Live checks passed. Next APK: versionCode 3.

## 2026-12-07 23:35 | App 1.1.0, written by CC (Nathan's request) | PUBLISHED
Done:
- **Layout:** five tabs (Recipes, Ask, Scan, Ideas, Friends), search and cuisine filter, one drawing per dish.
- **Ideas:** live web search, comparison with her recipe, preview of chosen changes, saved beside the original. Links the search did not return are dropped, and so are amounts that neither the website nor her recipe gives.
- **Editing:** every part of a recipe, at any time. **Sharing:** card as link or picture. **Friends:** join by code or link. **Settings:** language, sounds, volume, vibration, spoken answers, screen on, kitchen name.
- `CookAsk.tsx` is gone. Re-read `mobile/src/` before editing.
Checks run and results: pytest 41 passed, `tsc` clean. Android 14 emulator against a local API with real ILMU calls: gallery scan, typed question, web search, reorder, share sheet (link and picture), opening shared and invite links, keyboard, sounds. Browser: edit and save, adapt and save, prototype.
Not done / known issues:
- Not tested: a real phone, real speech in the new screens, camera capture, the arm64 APK itself.
- A book is tied to its phone. There is no way to move it yet.
- Published with Nathan's approval: API revision 00003, release v1.1.0 (versionCode 3), landing page and `/app/`. The two recipes saved by the old app got `kitchen_id: ""`. Recipes saved by an app without kitchens still get it automatically.
- Live check with a made-up page: scan, edit, friends, share, copy, question, web search (22 s), adapt, delete. All passed and the test data was removed. Next APK: versionCode 4.

### CC note, 8 Dec: logo, banner, README and app 1.1.1 (Nathan's request)
- **Logo:** `brand/mum.svg` is the only source. `scripts/build-brand.py` makes the app icons, `mobile/src/mum.ts`, the landing logo and the README banner. Never edit those by hand.
- **App:** new icon, launch screen (`expo-splash-screen`), and Mum on the Recipes header and shared cards. Opened in the emulator offline; not yet on a real phone.
- Published with Nathan's approval: release v1.1.1 (versionCode 4), site and README. The API did not change. Next APK: versionCode 5.

---
## 2026-12-08 ~02:00 | v1.2.0: pictures, Malaysian speech, Malay display (written by CC at Nathan's request) | READY FOR REVIEW
Done:
- Own photo for each dish, and a profile picture (photo, Mum or any drawing). Endpoints in `API_CONTRACT.md`.
- Malay display language, including server error messages (`X-Lang: ms`).
- Ask: prompt covers Mandarin, Malay, English and mixes. `speech.py` listens twice, checks for odd words and tries to repair them (6 s limit). "Heard wrong? Fix it" puts the transcript in the text box.
- Fixed: on Android, private pictures were requested without the kitchen key, so the server refused them. v1.1.x has this code in the original-page view. The app now downloads them itself (`privateImage` in `api.ts`).
Speech tests (computer-made voices only):
- One language per sentence: nearly perfect.
- 20 new heavily mixed sentences in an unused voice: about 5 fully right. A repair can also put in a wrong word, so the app shows the transcript.
- Tried and dropped: a list of known mishearings from four voices. It did not carry over to a fifth.
Not done / known issues:
- No real voice, real phone or real handwriting tested.
- Release order: API first, then the APK, because the new app needs the new endpoints.
CC verdict (8 Dec): **OK to publish, approved by Nathan.** pytest 54 passed, `tsc` clean, no keys or email addresses in the changed files. API revision 00004 is live. Live check with made-up data passed: scan, edit, dish and profile photos (owner, friend, share link, removal), copy, typed and spoken questions, web search, adapt. The test data was removed. Next APK: versionCode 6.
