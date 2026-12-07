# Mak's Buku — Master Engineering, Architecture & Product Blueprint (`MASTER_SHEET.md`)

> **Tagline:** Snap her notebook. Hear her voice.  
> **Hackathon Track:** ILMUCode 2026 — *"Pick someone you actually know. Find something that frustrates them. Build the fix with ILMUcode. Put it in their hands and get them using it."*  
> **Target Anchor & Cohort:** Malaysian Mothers (*Mak*) & Descendants / Second-Generation Home Cooks  
> **Sovereign AI Engine:** YTL AI Labs **ILMU** Multimodal Stack (`ilmu-vision-v1.3`, `ilmu-v3.1`, `ilmu-asr-v4.2`, `ilmu-tts-v2`, `ILMU Embeddings`)

---

## 1. Problem Statement

### 1.1 The Anchor Reality (Who & What)
Across Malaysia, mothers and grandmothers (*Mak*, *Ah Ma*, *Amma*) serve as the living custodians of family culinary heritage. Their single source of truth is often a worn, stained, unindexed exercise book (*buku*) filled with decades of scribbled recipes, crossed-out adjustments, and shorthand margin notes.

### 1.2 Three Interlocking Frustrations
1. **Stove-Side Retrieval Friction (The Cook's Pain):**
   - While standing over a hot wok or stove with wet, oily, or spice-stained hands, stopping to locate a fragile notebook, flip through unindexed pages, and squint at faded ink is slow, disruptive, and frustrating. Consequently, Mak rarely opens the book mid-cook and relies purely on aging memory.
2. **Tacit Knowledge & Memory Decay (*"Agak-Agak"* Syndrome):**
   - Handwritten entries intentionally omit critical parameters—writing *"santan agak-agak"* (coconut milk by feel), *"tumis sampai naik bau"* (sauté until fragrant), or *"api sederhana"* (medium flame). These sensory checkpoints, exact spoon-to-bowl ratios, and ingredient nuances (*"use young pink bunga kantan so it isn't bitter"*) exist solely in Mak's muscle memory and fade as time passes.
3. **Intergenerational Access & Comprehension Barrier (The Descendants' Pain):**
   - Children and grandchildren cook primarily off smartphones in separate households or cities. When they attempt to recreate family dishes, they cannot decipher Mak's multilingual shorthand, lack exact measurements when Mak herself is momentarily uncertain, and risk losing irreplaceable culinary heritage permanently.

---

## 2. Opportunities (Competitors, Domestic Demands & Real-World Scenarios)

### 2.1 Competitive Landscape & Structural Blind Spots
Existing global culinary platforms—most notably **Gronda**, alongside consumer recipe managers like **Paprika 4**, **CookBook App**, and **ReciScan**—fail to address the Malaysian domestic reality:

| Evaluation Dimension | Global Competitors (e.g., Gronda, Paprika 4) | Malaysian Household Reality (*Mak's Buku*) |
|---|---|---|
| **Target Persona** | Michelin/fine-dining chefs building creator brands (Gronda) or Western solo meal-planners | Malaysian mothers cooking daily heritage meals + children learning off phones |
| **Linguistic & Cultural Fit** | European languages only (EN, FR, DE, IT, ES); Western metric norms and ingredients | Code-switched *rojak* (Bahasa Malaysia, English, Mandarin, Hokkien/Hakka/Sarawak terms like *kacangma*, *belacan*, *taucu*, *gula apong*) |
| **Recipe Completeness** | Gronda users frequently report incomplete recipes missing quantities/steps; OCR apps blindly transcribe vague *"agak-agak"* text | Active **Tacit Gap-Filling Agent** detects missing ratios/timings and interviews Mak by voice to lock them in |
| **Stove-Side Ergonomics** | Dense social feeds, buffering plating videos, or tiny text requiring wet-hand scrolling | **2-Tab Accessibility UI**, native screen wake-lock, and hands-free **Speech-to-Speech (STS)** Q&A |
| **Access & Pricing Model** | Aggressive upfront paywalls (Gronda: USD 9.99/mo or USD 79.99–99.99/yr) with zero family sharing | **Zero-paywall Dual-Surface Model**: native Android APK for Mak + zero-login web vault link for children |

### 2.2 Domestic Demands & Malaysian Market Opportunity
- **Multigenerational Households & Urban Migration:** As young Malaysians move to Kuala Lumpur, Penang, Johor Bahru, or Kuching for work and study, cooking heritage dishes is a primary emotional anchor—yet traditional oral apprenticeship in the kitchen has shrunk.
- **Sovereign Linguistic Advantage:** Generic Western OCR and voice assistants mangled local terms (*"asam keping"* transcribed as *"awesome keeping"*). Leveraging YTL AI Labs' locally trained **ILMU** models unlocks accurate recognition of Malaysian dialects, colloquialisms, and culinary vocabulary while keeping personal family photos and voice notes on Malaysian sovereign cloud infrastructure.
- **Cohort Scalability:** Solving this for one mother validates an identical workflow for millions of Malaysian households, home bakers, and heritage food micro-entrepreneurs.

### 2.3 Real-World Scenarios
1. **Scenario A — Sunday Family Lunch Prep (Stove-Side Recall):** Mak is simmering *Kari Ayam Kapitan* and forgets whether she uses 200ml or 400ml of thick *santan* and when to add *asam keping*. Without washing her hands or opening her stained *buku*, she taps the oversized mic button and asks in *rojak*: *"Berapa banyak santan untuk Kari Kapitan ni?"* **Mak's Buku** retrieves her verified note and speaks back a crisp 1-sentence answer in 2 seconds.
2. **Scenario B — Afternoon Tea Digitization (Tacit Knowledge Elicitation):** A daughter snaps 3 pages from Mak's exercise book using the app. **ILMU Vision** reads the messy ink and flags *"bunga kantan — hiris agak-agak"*. The app asks Mak aloud: *"Mak, how many buds and should we use young or bloomed ones?"* Mak replies verbally: *"Use 1 young pink bud only, slice thinly — if bloomed too strong and bitter."* The system updates the recipe and tags it **`Voice Confirmed`**.
3. **Scenario C — Cooking in a Hostel/Apartment (Descendant Vault):** A son living in another state opens the shared GitHub Pages / web vault link on his phone, searches *"sambal petai"*, views the exact voice-verified measurements alongside a toggleable side-by-side scan of his mother's original handwriting, and cooks the dish accurately.

---

## 3. Proposed Solution & Design Philosophy

### 3.1 Core Value Loop (Strict Scope Discipline)
Rather than building a bloated social network or grocery-delivery aggregator, **Mak's Buku** executes a razor-sharp **3-Stage Heritage Loop**:
1. **Capture & Decode (`Scan Page`):** Snap a photo of a handwritten notebook page $\rightarrow$ extract multilingual text, crossed-out edits, and margin notes $\rightarrow$ structure into canonical JSON.
2. **Elicit Tacit Wisdom (`Quick Check with Mak`):** Automatically detect underspecified quantities/timings $\rightarrow$ interview Mak via natural voice $\rightarrow$ patch JSON fields with explicit provenance tracking (`provenance: "handwritten"` vs. `"voice_confirmed"`).
3. **Hands-Free Stove Recall & Family Sync (`Cook & Ask` + `Descendant Vault`):** Provide single-tap push-to-talk voice Q&A for Mak at the stove while instantly publishing a searchable, side-by-side digital vault for her descendants.

### 3.2 Visual Design System: "Whimsical Field-Kit" (Tactile Neo-Brutalism)
Designed for high legibility, zero intimidation for older adults, and joyful warmth:
- **Canvas & Surfaces:** Calm ice-blue canvas (`#DFF1FC`), crisp `2px` deep navy-charcoal ink borders (`#182232`), flat candy-pastel cards (`#FFFFFF` elevated cards, `#FBBF24` marigold CTAs, `#80E2AF` mint verified badges, `#FDF0B8` butter-cream prompt boxes, `#CBC3FA` lavender vault links), and hard zero-blur bottom keycap shadows (`0 4px 0 #182232`).
- **Accessibility-First Ergonomics:** Minimum `18px–22px` body typography, high-contrast labels, `tabular-nums` on all ingredient quantities, persistent screen wake-lock (`expo-keep-awake`), and a strict **2-Tab Navigation** (`1. Cook & Ask` and `2. Scan Page`) for Mak.

---

## 4. Deep Technology Architecture (Agentic System, RAG, Semantic Search, vLLM & STS)

### 4.1 Agentic Workflow (LangGraph State Machine)
Instead of fragile single-shot prompting, **Mak's Buku** orchestrates a stateful multi-node **LangGraph** agentic pipeline:
1. **`VisionIngestionNode` (`ilmu-vision-v1.3`):** Processes skewed, low-light notebook images; separates primary ingredient lists, sequential steps, crossed-out revisions, and margin annotations; preserves raw image provenance.
2. **`CulinaryStructurerNode` (`ilmu-v3.1` Structured Outputs):** Maps raw multilingual OCR output into a strict Pydantic JSON schema, preserving authentic Malaysian ingredients without Western substitution.
3. **`AmbiguityAuditorNode` (`ilmu-v3.1`):** Inspects every ingredient and step for vague qualifiers (*"agak-agak"*, *"secukup rasa"*, missing heat/duration). Routes conditionally:
   - *If gaps exist:* Generates $\le 3$ conversational, culturally natural clarification questions and enters `AWAITING_MAK_VOICE` state.
   - *If complete:* Marks recipe `VERIFIED` and triggers vector indexing.
4. **`TacitPatcherNode` (`ilmu-asr-v4.2` + `ilmu-v3.1`):** Receives Mak's spoken clarification, transcribes code-switched speech, patches only the targeted JSON fields, flips `provenance` to `"voice_confirmed"`, and appends sensory cues.
5. **`StoveSideQANode` (Hybrid RAG + `ilmu-v3.1` + `ilmu-tts-v2`):** Handles real-time cooking questions via semantic retrieval + grounded synthesis, strictly constrained to return 1–2 concise spoken sentences to prevent information overload at the stove.

### 4.2 Hybrid RAG & Semantic Search Pipeline
- **Chunking Strategy:** Each recipe is indexed at two granularities:
  - *Dish-Level Summary Document:* Title, regional tags (*Sarawak*, *Nyonya*, *Malay*), key aromatics, and cooking method.
  - *Ingredient/Step Atomic Chunks:* Individual ingredients with provenance metadata (`handwritten` vs. `voice_confirmed`) and sensory cues.
- **Dense Vector Retrieval (`ILMU Embeddings`):** Generates Malaysian-aware dense embeddings for natural-language queries (e.g., *"that spicy prawn dish with petai and gula apong"* or *"how much santan for chicken curry"*).
- **Metadata & Provenance Re-Ranking:** Boosts `voice_confirmed` chunks when answering quantitative questions so Mak's latest verbal corrections always override older, vague handwritten guesses.

### 4.3 High-Throughput Inference (`vLLM`) & Speech-to-Speech (`STS`)
- **vLLM Serving Engine:** YTL AI Labs' sovereign `ilmu-v3.1` and `ilmu-vision-v1.3` models run on vLLM-backed infrastructure with PagedAttention and continuous batching, delivering low Time-To-First-Token (TTFT) and deterministic JSON schema adherence (`response_format={"type": "json_object"}`).
- **Low-Latency Speech-to-Speech (STS) Loop:**
  1. **Audio Capture (`expo-audio`):** Records 16kHz mono `.m4a`/`.wav` audio with haptic press feedback.
  2. **Malaysian ASR (`ilmu-asr-v4.2`):** Accurately transcribes *rojak* phrasing (*"Mak guna berapa keping asam keping?"*).
  3. **Grounded LLM Generation (`ilmu-v3.1`):** Produces a direct 1–2 sentence culinary answer.
  4. **Neural TTS (`ilmu-tts-v2`):** Streams natural spoken audio back to the phone speaker over kitchen ambient noise in $< 2.5$ seconds end-to-end.

---

## 5. Complete Tech Stack & Infrastructure

| Layer | Technology / Service | Specific Role in *Mak's Buku* |
|---|---|---|
| **Mobile App (Mak's Device)** | **React Native + Expo SDK (TypeScript)** | Native Android app compiled locally via Gradle (`./gradlew assembleDebug` / `assembleRelease`, **zero EAS dependency**) |
| **Native Device Hardware** | `expo-camera`, `expo-audio`, `expo-keep-awake`, `AsyncStorage` | Flash-assisted notebook photography, push-to-talk audio recording, TTS speaker playback, screen wake-lock, and offline recipe cache |
| **Backend API Gateway** | **Python 3.11 + FastAPI + Uvicorn** | Async REST endpoints (`/scan`, `/clarify`, `/ask`, `/recipes`) handling multipart image/audio uploads and response streaming |
| **Agent & RAG Orchestration** | **LangGraph + LangChain** | Stateful cyclic graph managing OCR extraction, ambiguity auditing, voice patching, and hybrid RAG retrieval |
| **Sovereign AI Models** | **YTL ILMU Models API (`api.ilmu.ai/v1`)** | `ilmu-vision-v1.3` (OCR), `ilmu-v3.1` (LLM reasoning/JSON), `ilmu-asr-v4.2` (Speech-to-Text), `ilmu-tts-v2` (Text-to-Speech), `ILMU Embeddings` |
| **Cloud Compute Hosting** | **Google Cloud Run (`asia-southeast1`)** | Serverless containerized FastAPI deployment (`gcloud run deploy --source .`) with auto-scaling and secret env vars |
| **Cloud Database & Storage** | **Google Cloud Firestore + Cloud Storage (GCS)** | Firestore stores structured JSONB recipes + vector embeddings; GCS stores high-res original notebook scans |
| **Landing Page & Web Vault** | **GitHub Pages (Static HTML/Tailwind/JS)** | Zero-cost public landing page showcasing the project, demo video, and zero-login **Descendant Family Vault** preview |

### 5.1 End-to-End System Architecture Diagram

```text
+-----------------------------------------------------------------------+
|  MAK'S ANDROID PHONE (React Native + Expo SDK — Local APK)            |
|  [Tab 1: Cook & Ask (STS Mic + Wake-Lock)]  [Tab 2: Scan Page Camera] |
+-----------------------------------+-----------------------------------+
                                    | HTTPS (Multipart Image / Audio / JSON)
                                    v
+-----------------------------------------------------------------------+
|  GOOGLE CLOUD RUN (asia-southeast1) — Python FastAPI + LangGraph      |
|                                                                       |
|  1. VisionIngestionNode  ---> YTL ILMU Vision v1.3 (Multilingual OCR) |
|  2. AmbiguityAuditorNode ---> YTL ILMU v3.1 (JSON + 'Agak-Agak' Gaps) |
|  3. TacitPatcherNode     ---> YTL ILMU ASR v4.2 + ILMU v3.1 (Patch)   |
|  4. StoveSideQANode      ---> Hybrid RAG + ILMU v3.1 + ILMU TTS v2    |
+-------------------+-----------------------------------+---------------+
                    |                                   |
                    v                                   v
+-----------------------------------+   +-------------------------------+
|  GOOGLE CLOUD STORAGE & FIRESTORE |   |  GITHUB PAGES WEB VAULT       |
|  - Raw Notebook Page Scans (.jpg) |   |  - Zero-Login Family Access   |
|  - Provenance-Tagged Recipe JSON  |   |  - Side-by-Side Ink vs Digital|
|  - ILMU Dense Vector Embeddings   |   |  - Hackathon Landing Page     |
+-----------------------------------+   +-------------------------------+
```

---

## 6. Feasibility Analysis

### 6.1 Technical Feasibility
- **Proven OpenAI-Compatible Interface:** YTL AI Labs' ILMU API adheres to standard OpenAI SDK conventions, enabling rapid integration with FastAPI, LangChain, and LangGraph without custom transport protocols.
- **Zero-Bottleneck Deployment:** Deploying FastAPI directly to Google Cloud Run takes under 60 seconds per iteration, allowing live prompt tuning without rebuilding the mobile app. Exporting the Android `.apk` locally via `expo prebuild` and Gradle eliminates cloud build queue delays.
- **Offline Resilience:** Caching structured JSON and compressed scans in `AsyncStorage` ensures Mak can still read her recipes at the stove even if kitchen Wi-Fi fluctuates.

### 6.2 Operational & User-Adoption Feasibility (Hardware & UX Fit for Elderly Users)
- **Zero Onboarding Friction:** Mak does not create an account, type passwords, or navigate nested menus. Her child installs the `.apk` once on her phone; she interacts with two large buttons (`Cook & Ask` and `Scan Page`).
- **Voice-First Cultural Fit:** Malaysian mothers naturally explain recipes verbally while demonstrating hand gestures or spoon sizes. Capturing her voice in *rojak* removes the primary barrier (typing on a small phone keyboard).

### 6.3 Economic Feasibility
- **Near-Zero Marginal Cost:** Google Cloud Run scales to zero when idle; GitHub Pages hosts the landing page and descendant vault for free; Firestore/GCS free tiers easily cover thousands of household recipe pages and audio clips.

---

## 7. Impact & Scalability

### 7.1 Immediate Anchor Impact (Measurable Hackathon Validation)
- **Quantifiable Time Saved:** Reduces stove-side recipe lookup from 2–4 minutes of searching/flipping fragile pages to a $< 3$-second hands-free voice query.
- **Preservation of Irreplaceable Tacit Knowledge:** Converts ambiguous *"agak-agak"* shorthand into explicit, reproducible measurements and sensory checkpoints verified by Mak's own voice before those details are forgotten.
- **Verified Real-World Usage:** Demonstrated through real digitized pages from Mak's physical *buku*, live voice gap-filling recordings, and active usage by siblings accessing the shared Family Vault.

### 7.2 Long-Term Cultural & Ecosystem Impact
- **Safeguarding Malaysia's Intangible Culinary Heritage:** Every family's handwritten notebook holds micro-regional variations (*Sarawak Ayam Pansuh*, *Penang Nyonya Kari Kapitan*, *Kelantanese Kerabu*) that never appear in commercial cookbooks. **Mak's Buku** turns every household into a living digital archive.
- **Horizontal Expansion:** The exact same **Scan + Voice Gap-Filler + STS Recall** architecture generalizes seamlessly to:
  1. **Home Bakers & Micro-SME Hawkers** digitizing generational *kuih* and sauce formulas for younger family successors.
  2. **Traditional Herbalists & Caregivers** preserving handwritten family remedies and dietary care instructions.
  3. **Sovereign AI Showcase:** Demonstrates how YTL's **ILMU** multimodal stack solves deeply personal, culturally nuanced Malaysian problems that global Western AI apps overlook.
```