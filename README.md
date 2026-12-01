# KlarText

**Turn complicated German into simple German and plain English – and see how much easier it got.**

**Live demo:** https://klartext-de.netlify.app

German letters from offices, contracts and news are often hard to read, even for native speakers.
KlarText rewrites them in *Einfache Sprache* (B1) or *Leichte Sprache* (A2), translates them into plain English,
and measures readability before and after.

![KlarText screenshot](docs/screenshot.png)

## Features

- **Simple German at two levels** – B1 (Einfache Sprache) or A2 (Leichte Sprache, very short sentences).
- **Plain English translation** in the same step.
- **Readability score** for every text: the Amstad formula for German and Flesch reading ease for English
  (0 = very hard, 100 = very easy), with the improvement shown next to the result.
- **Text statistics** – words, words per sentence and a list of long words (13+ letters).
- **Keeps the facts** – names, dates, amounts, deadlines and paragraph layout stay the same.
- **Long texts** are split at paragraphs and processed part by part.
- **Works without an AI key.** It uses the free Pollinations API. If the free tier is busy, the app waits and retries
  with a countdown. If the AI fails, English falls back to Google Translate.
- **Live streaming:** the answer appears word by word while the AI writes it (first words after about 3–4 s).
- Responsive, light design for phone and desktop.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| API | Netlify Edge Function (`/api/simplify`) – keeps the prompt on the server and streams the AI answer (server-sent events) |
| AI | Pollinations text API (OpenAI-compatible) |
| Tests | Vitest (readability maths, chunking, API handler with mocked AI) |
| Linting | oxlint |

## How it works

```
Browser (React)                    Netlify Function                  AI
 ├─ split text into parts  ──POST /api/simplify {text, level}──▶  build prompt  ──▶  Pollinations
 ├─ show text while it streams ◀──── server-sent events ─────────  pass stream on ◀── (stream: true)
 ├─ readability scores (local)
 └─ countdown + retry on 429
```

- `src/lib/readability.ts` – syllable counting, sentence splitting, Amstad and Flesch formulas.
- `src/lib/prompt.ts` – the prompt and the parser for the AI answer.
- `src/lib/convert.ts` – splits long texts, reads the stream, retries, falls back to Google Translate.
- `netlify/edge-functions/simplify.ts` – the serverless API (an edge function, so long answers are not cut off by a 10 s limit).

## Run it locally

```bash
npm install
npm run dev      # app + API on http://localhost:5173
npm test         # unit tests
npm run build    # production build in dist/
```

## Deploy

Connect the repository to Netlify (or run `netlify deploy --prod`). `netlify.toml` sets the build command,
and the edge function is picked up from `netlify/edge-functions`.

## Limits

AI output can contain mistakes. Always check important texts (legal or official letters) against the original.
