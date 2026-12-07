# Mak's Buku: Master Engineering, Architecture & Product Blueprint

> **Tagline:** Snap her notebook. Hear her voice.
> **Hackathon:** ILMUcode: Jom Bina 2026. *"Pick someone you actually know. Find something that frustrates them. Build the fix with ILMUcode. Put it in their hands and get them using it."*
> **Aim:** a mobile app that is easy to reach and use for Malaysian mothers and home cooks of every background, giving them one place to **collect, share and explore** family recipes and cuisines.
> **Anchor user:** Mak, one real mother with a handwritten recipe notebook, who speaks Mandarin and English every day. Other Malaysian families come after her.
> **AI:** YTL AI Labs **ILMU** models (`ilmu-vision-v1.3`, `ilmu-v3.1`, `ilmu-asr-v4.2`, `ilmu-tts-v2.1`)

**How to read this document:** §1–3 describe the product. **§4 is the only place that says what exists today.** Anything not marked as working there is not yet a claim.

---

## 1. Problem Statement

### 1.1 Who and what
Across Malaysia, mothers and grandmothers (*Mak*, *Ah Ma*, *Amma*) keep their families' cooking. Their source is often a worn, unindexed exercise book (*buku*) with years of recipes, crossed-out changes and margin notes. Others carry the recipes only in memory.

### 1.2 Frustrations
1. **Finding it at the stove.** With wet or oily hands, looking for a fragile notebook and flipping through it is slow, so it often stays shut.
2. **"Agak-agak".** Entries say *"santan agak-agak"* or *"tumis sampai naik bau"*. The real measure lives in her hands and is lost if nobody asks.
3. **The next generation cannot follow it.** Children cook from their phones, often elsewhere, and cannot read the shorthand or guess the amounts.
4. **Recipes stay scattered.** Dishes sit in notebooks, chat messages and memories, with no single place to keep them, pass them on or discover another family's cooking.

---

## 2. Opportunity

### 2.1 Gap
Recipe apps such as Paprika, CookBook and ReciScan, and chef platforms such as Gronda, are built mainly around typed or web recipes, Western languages or professional cooks. Mak's Buku is built around handwriting, mixed Malaysian speech and asking the cook to fill the gaps. *(This comparison is from desk review and has not been independently verified.)*

### 2.2 Malaysian background
Home cooking spans Malay, Chinese, Indian, Nyonya, Sabahan, Sarawakian and many other kitchens, and one family's notebook often mixes languages. The aim is one app that serves all of them without forcing a Western format or swapping local ingredients.

**Starting point:** Mandarin and English, mixed the way the anchor user speaks, plus Bahasa Melayu. Other languages are added only after they are tested (see §4).

### 2.3 Scenarios
1. **Stove side:** Mak asks aloud, *"Berapa banyak santan untuk kari ni?"* and hears a short answer from her own recipe.
2. **Capture:** her child photographs a page; the app asks Mak about the vague parts; her spoken answers are saved and marked **Voice Confirmed**.
3. **Share:** her son in another state receives the recipe on WhatsApp with her confirmed amounts, and opens the app to see her original handwriting.
4. **Explore:** a home cook searches the collection or filters by cuisine to find something new to try.

---

## 3. Solution

### 3.1 Value loop
1. **Collect:** photograph a handwritten page; the app reads it and structures it, keeping the original words.
2. **Complete:** it spots vague amounts and timings and asks Mak, who answers by voice.
3. **Cook:** push-to-talk questions with spoken answers.
4. **Share:** send a recipe to family on WhatsApp as readable text.
5. **Explore:** search and filter the collection by dish, ingredient or cuisine.

Not in scope for this build: social feeds, follows, comments, shopping, accounts.

### 3.2 Visual design: "Whimsical Field-Kit"
- Ice-blue canvas `#DFF1FC`, 2px navy ink borders `#182232`, flat pastel cards (white, marigold `#FBBF24`, mint `#80E2AF`, butter `#FDF0B8`, lavender `#CBC3FA`), hard bottom shadow `0 4px 0 #182232`.
- Body text 18px or larger, high contrast, `tabular-nums` quantities, screen stays awake while cooking, two tabs only.

### 3.3 Easy to access and use
- **Android app:** downloaded as an APK from the landing page and installed once by a family member. No sign-up.
- **Landing page:** explains the app and holds the download button, plus a link to a browser prototype with sample recipes.
- **Language:** labels in English and Simplified Chinese together. Questions follow the language of the page, and answers follow the language of the question.
- **Voice first:** no typing needed to ask or answer.

---

## 4. Current status (as of 7 Dec 2026, afternoon)

| Capability | Status |
|---|---|
| Read a page, structure it, raise up to 3 questions | Built; tested with a sample page, **not yet with real handwriting** |
| Answer from stored recipes (text) | Built and tested |
| Voice questions, spoken replies, voice answers in the app | Web: voice answers tried once by a person; spoken question and reply not yet heard in the app. Android: uploads and reply playback work in an emulator; real speech on a phone not yet tested |
| Original page beside the recipe, provenance badges | Built |
| English and Chinese labels | Built |
| Mandarin-English pages, speech and replies | Built; tested with a page in handwriting-style fonts and computer-made speech, **not yet with real handwriting or a real voice** |
| Search and cuisine filter | Planned |
| Share a recipe to WhatsApp | Planned |
| API on Cloud Run | Live |
| Android app (APK) | Built; checked in an emulator, **not yet on a phone** |
| Landing page and browser prototype | Built. The prototype is hardcoded: sample recipes, no AI calls, nothing saved |
| Real use by Mak | **Not yet** |
| Tamil | Not supported by ILMU's speech models |
| Embedding-based search | Not built |
| Private family spaces and accounts | Not built. **Everyone who uses the app sees every recipe**, so only recipes the owner agrees to publish go in |

---

## 5. Technology

### 5.1 Stack
| Layer | Technology | Role |
|---|---|---|
| App | React Native, Expo SDK 57, TypeScript | Android app, built locally as an APK with Gradle, no EAS |
| API | Python 3.11, FastAPI | Scan, clarify, ask and recipe endpoints |
| Pipeline | LangGraph | Scan flow: transcribe → structure → audit |
| AI | ILMU API | Vision, chat, speech-to-text, text-to-speech |
| Hosting | Google Cloud Run, `asia-southeast1` (Singapore) | API |
| Data | Firestore and a private Cloud Storage bucket | Recipes and page photos |
| Landing page | GitHub Pages | Static page with the APK download |

### 5.2 Flow
```text
Android app (APK)
   │  HTTPS: photo, audio or text
   ▼
Cloud Run (FastAPI)
   ├─ Scan:    ILMU vision → ILMU chat (structure) → ILMU chat (audit)
   ├─ Clarify: ILMU speech-to-text → update the one field asked about
   └─ Ask:     ILMU speech-to-text → ILMU chat over stored recipes → ILMU speech
   │
   ▼
Firestore (recipes) + Cloud Storage (page photos)
```

### 5.3 Design choices
- **Provenance:** every ingredient and step is marked as handwritten or voice confirmed.
- **No vector search yet:** the collection is small, so stored recipes are passed straight to the model.
- **Original words:** nothing is translated or substituted when a page is read.

---

## 6. Feasibility

- **Technical:** ILMU follows the OpenAI request format. Chat, vision on printed text, speech-to-text and text-to-speech responded correctly on 7 Dec. An Android build of the empty starter app succeeded locally.
- **Main risk:** reading real handwriting. It decides how much the user must correct.
- **Adoption:** no account, two tabs, voice instead of typing. To be confirmed in the session with Mak.
- **Cost:** pay-per-use ILMU calls and small Google Cloud usage. Cost per recipe has not been measured. One Cloud Run instance stays warm during judging.

---

## 7. Impact and next steps

### 7.1 What success looks like (to be measured with Mak)
- She finds an amount by asking, without opening the notebook.
- Vague entries become amounts she has confirmed herself.
- A family member opens a shared recipe and can cook from it.

Results will be recorded here only after they happen.

### 7.2 Where it goes next
1. Private family collections, with the owner choosing what is public.
2. Cantonese replies (ILMU can speak it), and Tamil when the models support it.
3. Adding recipes by voice or typing for cooks without a notebook.
4. Better discovery across cuisines, using embedding search.
5. Home bakers and hawkers preserving family formulas for successors.
