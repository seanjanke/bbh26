<p align="center"><img src="docs/title.webp" alt="Xplain: an earlier chest X-Ray, the current one, and the current one with both lungs outlined and the change in the right lower lung filled in blue" width="100%" /></p>

<h3 align="center">See what your doctor sees</h3>

<p align="center">Xplain draws what matters onto your X-Ray or scan and tells you what it means, in plain words.</p>

<p align="center"><a href="https://xplain-health.onrender.com"><b>Try it live at xplain-health.onrender.com →</b></a></p>

<p align="center">Built at Big Berlin Hack 2026 · F13 track</p>

<br>

## The problem

You had an X-Ray. A few days later the image shows up in your patient portal, together with a report that says something like *"consolidation in the right lower lobe"*. Your next appointment is in a week.

So you stare at a grey picture you can't read and search the words in the report. The internet hands you every possible worst case. You don't know where on the image the problem even is, or whether it's better or worse than last time.

The image is yours, but right now only your doctor can read it, and your doctor has ten minutes.

## Our solution

Xplain turns the X-Ray into something you can understand in a minute. Upload the image and Xplain draws the finding right onto **your own X-Ray**, explains in plain words what it is and what usually happens next, and reads it to you if you'd rather listen. Add an older X-Ray and you see what changed since then. Every explanation links to trusted health sites, so you can read on without ending up on a forum.

Want to see it? **Try an example** on the start page loads a synthetic X-Ray with a patch in the right lung, together with an earlier X-Ray of the same chest, and runs the whole flow.

<p align="center"><img src="docs/drawing-labels.webp" alt="F13's redraw of the chest as tilted 3D layers on a blue background, labelled: the cloudy patch in the right lower lung, highlighted in blue, and the healthy left lung, dark and full of air" width="80%" /></p>

## Why it's different

**🩻 Drawn on your image, not a textbook picture.** F13 redraws your X-Ray as a vector drawing with every part named. That's how Xplain knows where your lungs are on your film, and marks the finding there, not on a generic diagram.

**🏥 Straight from the hospital.** Hospitals don't store X-Rays as normal pictures. They use DICOM, the standard format for medical images, and that's what you get on a CD from the hospital or as a download from your patient portal: usually a `.dcm` file, sometimes a file with no ending at all. Normal photo viewers and most apps can't open it. Xplain reads it directly, with the brightness the radiographer set. It uses only the image and ignores the patient details stored in the same file (name, date of birth, IDs).

**📐 Before and after, lined up properly.** Two X-Rays are never taken quite the same way: you stand a little differently, the machine is set a little differently. So before comparing anything, Xplain matches the brightness of the two images and aligns the older one onto the new one: shift, rotation, scale and tilt. Only then does it look for what changed, inside the lungs only, and it ignores small specks that come from exposure or breathing.

**💬 Plain words, not jargon.** Gemini looks at the image itself and explains it the way a good doctor would to a friend: what's visible and where, what it might be, how it shows on an X-Ray, what looks normal, and what usually happens next. Medical terms come with their plain meaning.

**🔊 Listen instead of read.** Gradium reads the explanation aloud, and each sentence lights up as it's spoken. Easier for older patients, for anyone who's anxious, and for anyone who'd rather keep their eyes on the image.

**📚 Sources you can trust.** Tavily finds patient-information pages about the finding, only from an allow-list of trusted sites such as the NHS, MedlinePlus and RadiologyInfo.

**👆 Tap any part to learn what it is.** Every shape in F13's drawing of your chest knows what it is. Tap a lung, a rib, your collarbone or your spine, on your phone or with your mouse, and it lights up with a short card in plain words: what the part is, and what a doctor looks for there on an X-Ray. Tap the finding, and Xplain explains that. You learn to read your own X-Ray by touching it, instead of staring at grey shapes.

**🧊 Your chest in 3D.** F13's drawing splits into layers (spine, lungs, ribs, shoulders) that float apart and tilt as you move your pointer, with the finding lit up in place.

**❓ The questions you'd ask anyway.** What could this be? Is it serious? When should I see a doctor sooner? Answered in general terms, with the warning signs to watch for. No medicines, no doses.

**🤝 Honest by design.** Xplain only describes what's clearly visible, uses careful wording ("may", "often"), turns away images that aren't chest X-Rays, and always sends you back to your doctor.

## Built with our partners

| Partner | What it does in Xplain |
| --- | --- |
| **F13** | Redraws the image as an SVG with named parts. The browser lays this drawing out off-screen and reads the shape of each part from it (today: each lung). Those shapes drive everything visual: the finding area on the image, the outlines in the comparison, and the separate layers of the 3D drawing. |
| **Gemini** | Reads the image directly and returns structured JSON (Pydantic schema): headline, 7–10 sentence explanation, findings with where they are, and an FAQ. It also checks that the upload is an image Xplain supports (today: a chest X-Ray). |
| **Gradium** | Text-to-speech for the explanation. Each sentence is spoken separately, so the page can highlight the one being read. |
| **Tavily** | Finds patient-information pages about the finding, limited to an allow-list of trusted sites (NHS, MedlinePlus, RadiologyInfo, Mayo Clinic, Cleveland Clinic and others). |

## Under the hood

| Part | How it works |
| --- | --- |
| **DICOM** | `pydicom` reads the file and keeps only the pixels. It applies the file's own value scaling and brightness window (or spreads the middle 98 % of values when there is none), flips images stored inverted (`MONOCHROME1`), and decodes compressed DICOM (JPEG Lossless, JPEG 2000, JPEG-LS, RLE) with GDCM and pylibjpeg. The result is a PNG for the rest of the flow. The patient details in the file are never read or stored. |
| **Redrawing the image** | F13's Espresso model turns the X-Ray into an SVG with named parts. The image is first converted to grayscale and scaled so the longest side is 1024 px and both sides are multiples of 16. That way F13's drawing lines up exactly with the image. |
| **Reading the image** | Gemini gets the image itself and returns structured JSON (Pydantic schema): headline, a 7–10 sentence explanation, the findings with side and zone, and an FAQ. It also decides whether the upload is a chest X-Ray at all. |
| **Marking the finding** | The browser lays out F13's drawing off-screen and reads the shape of each lung from it. It picks the lung shapes on the finding's side and height and merges them into one area with SVG morphology filters. The patient's right is the image's left. |
| **Lining up two X-Rays** | Brightness is matched first: the 5th and 95th percentiles of the older image are mapped onto the new one. Then OpenCV's ECC algorithm finds the affine transform (shift, rotation, scale, shear) that best lays the older X-Ray over the new one. |
| **Measuring the change** | The aligned images are subtracted and smoothed. Areas that got whiter count as denser, areas that got darker as clearer. The gaps the ribs leave are closed, small specks are dropped, and only changes inside F13's lungs that cover more than 3 % of a lung are shown. |
| **Sources** | Tavily search, limited to an allow-list of trusted health and radiology sites. |
| **Voice** | Gradium text-to-speech, one request per sentence so the page can highlight the sentence being spoken. |
| **3D drawing** | F13's parts are grouped into layers and stacked with CSS 3D transforms that follow the pointer. Flat on touch screens and for people who prefer reduced motion. |
| **Tap to explain** | Each of F13's named parts (lung, rib, vertebra, clavicle, scapula, sternum, heart, diaphragm and more) is matched to a short plain-words card. A tap lights up the whole part in every layer: both halves of a lung, all the vertebrae, or a single rib. Lungs are found by colour, because F13 sometimes names them "rib". |
| **Stack** | FastAPI (Python) and React 19 with Vite, Tailwind CSS and Motion. |
| **Speed and cost** | Every model call is cached on disk by a hash of its input and prompt, so the example opens instantly and the same upload never spends credits twice. |
| **Safety** | API keys stay on the server. Uploads are size-limited and must decode as an image. Endpoints that call paid models are rate-limited per client, and every response carries a strict Content Security Policy and security headers. |

```mermaid
flowchart LR
  U[X-Ray or scan] --> R["F13<br/>redraw"]
  U --> E["Gemini<br/>explain"]
  U -. earlier image .-> C["OpenCV<br/>align and compare"]
  R --> A[Anatomy in the browser]
  E --> A
  C --> A
  A --> V[Marked image and 3D drawing]
  E --> S["Tavily<br/>sources"]
  E --> T["Gradium<br/>voice"]
```

## What's coming soon

**More of the body.** Hands, knees, the spine: each needs F13 to name the parts and Gemini to know what to look for, and the rest of the flow stays the same.

**More scan types.** CT and ultrasound, where seeing your own image explained helps just as much.

**Sharper marks.** Today the mark covers the zone of the lung where the finding is. Next, its exact outline.

**Your context, not just the image.** Let people add how they feel and what their doctor said, so the explanation fits them and not only the picture.

**Comparisons that forgive more.** Today two X-Rays should be taken in a similar way. Next, lining up images taken lying down and standing, or months apart with a different machine.

**More languages.** For the text and the voice. Gradium already has German, French and Spanish voices set up.

**A summary for the doctor.** One page with the marked image, what changed, and the questions to ask at the next appointment.

## Run it locally

You need Python 3.12 with [uv](https://docs.astral.sh/uv/), and Node 22 or newer.

1. Put your keys in a `.env` file in the repo root (see [`.env.example`](.env.example)):

   ```
   ESPRESSO_API_KEY=...   # F13
   GEMINI_API_KEY=...
   GRADIUM_API_KEY=...
   TAVILY_API_KEY=...
   ```

2. Start the API:

   ```bash
   cd api && uv run uvicorn app.main:app --port 8000 --reload
   ```

3. Start the web app in a second terminal, then open http://localhost:5173:

   ```bash
   cd web && npm install && npm run dev
   ```

The Vite dev server forwards `/api` to port 8000. For production, run `npm run build` in `web/` and start the API: it serves the built frontend from `web/dist` on the same port.

**Deploy:** the [`Dockerfile`](Dockerfile) builds the frontend and the API into one image, and [`render.yaml`](render.yaml) deploys it on Render. The image ships the example's model results from `api/seed-cache`, so the example opens instantly without spending credits.

<details>
<summary><b>API endpoints</b></summary>

| Endpoint | Input | Output |
| --- | --- | --- |
| `POST /api/convert` | `file` (DICOM, up to 60 MB) | The image as a PNG |
| `POST /api/redraw` | `image` (file) | F13's SVG with tagged parts, its size, and the prepared image |
| `POST /api/explain` | `image` (file) | Headline, explanation, findings, FAQ |
| `POST /api/compare` | `current`, `earlier` (files) | Changed regions as SVG paths |
| `POST /api/sources` | `{ topic, language }` | Trusted pages about the topic |
| `POST /api/speak` | `{ text, language }` | WAV audio |
| `GET /api/health` | — | `{ ok: true }` |

</details>

<details>
<summary><b>Project layout</b></summary>

```
api/                 FastAPI backend (Python, uv)
  app/main.py        HTTP endpoints
  app/f13.py         F13 Espresso client and image preparation
  app/explain.py     Gemini prompt and response schema
  app/compare.py     Aligning and comparing two X-Rays
  app/dicom.py       Reading DICOM files from the hospital
  app/voice.py       Gradium text-to-speech
  app/sources.py     Tavily search on trusted sites
  app/security.py    Headers, rate limits, safe file serving
  app/cache.py       Disk cache for model calls
web/                 React 19 + Vite + Tailwind v4 frontend
  src/App.tsx        Start page, results page and data flow
  src/components/    Panels, overlays, 3D drawing, explanation
  src/lib/           API client, anatomy from F13's SVG, change measuring, narrator
  public/example/    The example X-Rays (see CREDITS.md there)
scripts/             Cache warm-up for the example
```

</details>

## Credits

- Example images: a public-domain chest X-Ray from Wikimedia Commons, and a **synthetic** variant of it with a pneumonia-like patch added. Details in [`web/public/example/CREDITS.md`](web/public/example/CREDITS.md). Neither is a real patient's case.
- Built with F13, [Gemini](https://ai.google.dev), [Gradium](https://gradium.ai), [Tavily](https://tavily.com), FastAPI, OpenCV, pydicom, React, Motion and Tailwind CSS. The interface font is Inter.

<br>

<p align="center">
  <sub>Xplain is a hackathon prototype, not a medical device. It does not diagnose anything and can be wrong: the explanation comes from an AI model looking at the image, not from a radiologist. Always talk to your doctor about your X-Ray or scan and how you feel. In an emergency, call your local emergency number.</sub>
</p>
