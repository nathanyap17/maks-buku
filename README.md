<p align="center">
  <img src="brand/banner.png" alt="Mak's Buku. Snap her notebook. Hear her voice. A cartoon mum holds her recipe book behind a table of dim sum, nasi lemak, roti canai and teh tarik." width="100%">
</p>

<p align="center">
  <a href="https://nathanyap17.github.io/maks-buku/"><b>Landing page</b></a> &nbsp;|&nbsp;
  <a href="https://github.com/nathanyap17/maks-buku/releases/latest/download/maks-buku.apk"><b>Download for Android</b></a> &nbsp;|&nbsp;
  <a href="https://nathanyap17.github.io/maks-buku/app/"><b>Try the browser prototype</b></a>
</p>

# <img src="brand/logo.svg" alt="" width="52" align="top"> Mak's Buku

Mum writes "soy sauce 少许", just a little. How much is a little?

**Mak's Buku** is an Android app that reads a mother's handwritten recipe book, asks her about the vague parts, and answers out loud while she cooks. It works in Mandarin, English and Malay, and tries to follow sentences that mix them. "Mak" is Malay for mother, and "buku" is book.

> Built with ILMUcode for the ILMUcode: Jom Bina Hackathon, December 2026, by Nathan Yap Jia De.

## What it does

<img src="brand/screens.png" alt="Four app screens: the recipe list, a steamed egg recipe with an amount confirmed by Mum, a website's version beside hers, and a recipe card ready to share." width="100%">

<sub>Screens from the browser prototype, which uses sample recipes.</sub>

| | |
|---|---|
| **Snap a page** | Reads the handwriting and sorts it into ingredients and steps, in her own words. |
| **Ask Mum** | Finds up to three vague spots, such as 少许 or *agak-agak*, and asks her. She answers by voice, and that amount is marked "Mum confirmed". |
| **Cook and ask** | Tap the mic, ask "这个鸡要 steam 多久？", and hear a short answer from the recipes in the book. |
| **See how others cook it** | Searches recipe websites, links each one, and compares it with her recipe. Changes she likes are saved as a new version, and her original stays. |
| **Send it as a card** | Shares a recipe as a link or a picture, on one of three tablecloths. The link opens without the app. |
| **Join kitchens** | Swap a six-character code with family, then read and save each other's recipes. |
| **Use your own pictures** | Add a photo of the dish, or keep its drawing. Choose a profile picture for your kitchen too. |
| **Pick a language** | Shows its buttons and messages in English, Chinese, Malay, or English and Chinese together. |
| **Change anything** | Edit, add, remove or reorder any line. Each line shows where it came from: her page, her voice, an edit or a website. |

## Install on Android

1. On the phone, [download `maks-buku.apk`](https://github.com/nathanyap17/maks-buku/releases/latest/download/maks-buku.apk).
2. Open the file. If Android asks, allow your browser to install apps.
3. Open Mak's Buku and scan a page.

It needs a 64-bit ARM phone, which most current Android phones are, and an internet connection. There is no sign-up.

## How it works

```mermaid
flowchart LR
  app["Android app<br/>Expo, React Native"]
  subgraph run["Google Cloud Run"]
    api["FastAPI"]
    scan["Scan graph (LangGraph)<br/>read, sort, find vague amounts"]
    scout["Ideas graph (LangGraph)<br/>search, check links, compare"]
    api --> scan
    api --> scout
  end
  ilmu["ILMU models<br/>vision, chat, speech, web search"]
  db[("Firestore<br/>recipes, kitchens")]
  photos[("Cloud Storage<br/>photos")]
  app <--> api
  api --> ilmu
  scan --> ilmu
  scout --> ilmu
  api --> db
  api --> photos
```

Follow one line of the page:

1. `ilmu-vision-v1.3` reads "soy sauce 少许" as she wrote it.
2. `ilmu-v3.1` sorts it into a name and an amount. It is told never to invent a number.
3. The amount is vague, so the app asks: "妈，soy sauce 要放几汤匙？"
4. She says "两汤匙". Only that amount changes, and it is marked as confirmed by voice.

### ILMU models

| Model | Job |
|---|---|
| `ilmu-vision-v1.3` | Reads the handwritten page |
| `ilmu-v3.1` | Sorts recipes, writes questions, answers and compares |
| `ilmu-asr-v4.2` | Turns speech into text |
| `ilmu-glm-5.3` | Tries to put back words misheard in mixed-language speech |
| `ilmu-tts-v2.1` | Speaks the questions and answers |
| `ilmu-glm-5.3-flash` | Searches the web for recipes |

### Guarding against made-up recipes

- A website is shown only if the search really returned that link.
- A suggested change is dropped if it contains an amount that neither the website nor her recipe gives.
- Changes are previewed first. Nothing is saved until she says so.

## How ILMU was used

ILMU had two separate jobs, each with its own API key. **ILMUcode helped build the app. The ILMU API runs inside it.**

| | ILMUcode | ILMU API |
|---|---|---|
| **What it is** | The coding tool used during development | The AI models the server calls |
| **What it did** | Wrote the first working server and app, fixed problems found in review, and built the first APK | Reads pages, sorts recipes, listens, answers, speaks and searches the web |
| **Needed to use the app?** | No | Yes, for every AI feature |
| **Key name in the dashboard** | `ILMUcode` | `sfws-jbh-ilmu-workspace-26-1` |
| **Requests** | 365 | 332 |
| **Tokens** | 10.47 million | 350,950 |
| **Credit spent** | None shown | RM 0.89 |

<img src="brand/ilmu-usage-by-key.png" alt="ILMU dashboard, usage by API key. The ILMUcode key made 365 requests and used 10.47 million tokens, all on ilmu-glm-5.3-flash. The app's key made 332 requests, used 350,950 tokens and spent RM 0.89 across five models." width="100%">

<sub>Usage by key. The owner's email address and parts of the keys are covered.</sub>

The app's 332 requests, by job:

| Model | Job in the app | Requests | Credit |
|---|---|---|---|
| `ilmu-v3.1` | Sorting, questions, answers and comparisons | 132 | RM 0.55 |
| `ilmu-asr-v4.2` | Speech to text | 97 | RM 0.15 |
| `ilmu-tts-v2.1` | Text to speech | 57 | RM 0.15 |
| `ilmu-vision-v1.3` | Reading handwritten pages | 27 | RM 0.05 |
| `ilmu-glm-5.3-flash` | Web search for Ideas | 19 | None shown |

<img src="brand/ilmu-usage-total.png" alt="ILMU dashboard for the Jom Bina plan, showing 10.9 million tokens, 697 requests and RM 0.89 of credit spent over seven days. The chart rises from zero on 6 December to nearly 11 million tokens on 7 December." width="100%">

<sub>Both keys together: 697 requests. The credit balance is covered.</sub>

**Reading these numbers**

- The chart ends on 7 December 2026, so these figures are a snapshot, not the final total. `ilmu-glm-5.3`, added on 8 December for mixed speech, does not appear in them.
- Credit per model is rounded, so the rows add up to RM 0.90 instead of RM 0.89.
- The API requests include development and testing. They do not show how many people used the app.
- ILMUcode was not the only coding tool. Claude Code's part is listed under [Credits](#credits), and its usage is not in these figures.

## Privacy

- Each phone has its own recipe book, opened by a secret key kept on that phone. The server stores only a hash of the key.
- Recipes are visible to your kitchen and the kitchens you join. Recipes saved with version 1.0.0 stay visible to everyone until someone saves them to their book.
- Anyone with a share link can read that recipe. It includes your photo of the dish, if you added one. The page photo and her spoken notes are left out.
- Only you and the kitchens you join can see your profile picture.
- Location data is removed from every photo before it is stored.
- Page photos, recordings and text are sent to ILMU for processing. For Ideas, the dish name, main ingredients and request also go to a web search provider.

## Run it yourself

You need Python 3.11, Node.js and an ILMU API key. The commands are for PowerShell, from the repository root.

**Server**

```powershell
py -3.11 -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.in
Copy-Item backend\.env.example backend\.env
```

Put your key in `backend\.env`, then start the server. Recipes are saved in a local folder, so no Google Cloud account is needed.

```powershell
backend\.venv\Scripts\python -m uvicorn app.main:app --app-dir backend --port 8080
```

**App in a browser**

```powershell
cd mobile
npm install
Copy-Item .env.example .env
npx expo start --web
```

**Android APK**

This also needs the Android SDK and a JDK (we used 21). Run it inside `mobile`, with the address of a server your phone can reach over HTTPS.

```powershell
$env:EXPO_PUBLIC_API_URL = "https://your-server"
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease "-PreactNativeArchitectures=arm64-v8a"
```

The APK is written to `mobile\android\app\build\outputs\apk\release\`. If Windows reports that a path is too long, see Stage 4 in [planning/PLAN.md](planning/PLAN.md).

**Tests**

```powershell
backend\.venv\Scripts\python -m pytest backend
```

```powershell
cd mobile; npx tsc --noEmit
```

## What's in the repository

| Folder | Contents |
|---|---|
| `backend/` | FastAPI server, LangGraph flows and tests |
| `mobile/` | The Android app, which also builds the browser prototype |
| `landing/` | Source of the landing page |
| `docs/` | The published site, generated by `scripts/build-web.ps1` |
| `brand/` | Logo and banner, built by `scripts/build-brand.py` |
| `planning/` | Plan, [API contract](planning/API_CONTRACT.md) and handoff log |

[MASTER_SHEET.md](MASTER_SHEET.md) is the original product blueprint. Where it differs from this page, this page describes what was built.

## Where it stands

This is an early version. It has been tested in an Android emulator and a browser, with sample pages and computer-made speech.

- **Next:** real handwriting, real kitchens and real phones.
- **Mixed speech is hit and miss.** Questions in one language come through almost perfectly. When languages are mixed in one sentence, words are often misheard: in our hardest test, about 5 of 20 sentences came out fully right. The app shows what it heard, and one tap lets you correct it. Typing a mixed question avoids this.
- **Known limit:** a book is tied to its phone, so uninstalling the app can lose access to it.
- **Later:** moving a book to a new phone, and Tamil.

## Credits

- **AI models:** ILMU by YTL AI Labs. ILMU names and trademarks belong to their owners.
- **Development:** ILMUcode wrote the first working version of the server and app. Claude Code did the setup, review and deployment, then the Mandarin and English support, the new layout, web search, sharing, friends, editing, pictures, settings and the Malay display, the landing page, the logo and this README.
- **App:** [Expo](https://expo.dev), [React Native](https://reactnative.dev), [react-native-svg](https://github.com/software-mansion/react-native-svg), [react-native-view-shot](https://github.com/gre/react-native-view-shot), [AsyncStorage](https://github.com/react-native-async-storage/async-storage) and [react-native-web](https://github.com/necolas/react-native-web).
- **Server:** [FastAPI](https://fastapi.tiangolo.com), [LangGraph](https://github.com/langchain-ai/langgraph), [Pydantic](https://docs.pydantic.dev), [Pillow](https://python-pillow.org), [HTTPX](https://www.python-httpx.org), and the Google Cloud client libraries.
- **Fonts:** Baloo 2, Atkinson Hyperlegible, Kalam and Long Cang, from Google Fonts.
- **Drawings and button sounds:** made in code for this project.
