# KlarText

**Turn complicated German into simple German and plain English – and see how much easier it got.**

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
- Responsive layout with automatic light and dark mode.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| API | Netlify Function (`/api/simplify`) – keeps the prompt on the server and calls the AI service |
| AI | Pollinations text API (OpenAI-compatible) |
| Tests | Vitest (readability maths, chunking, API handler with mocked AI) |
| Linting | oxlint |

## How it works

```
Browser (React)                    Netlify Function                  AI
 ├─ split text into parts  ──POST /api/simplify {text, level}──▶  build prompt  ──▶  Pollinations
 ├─ readability scores (local)  ◀──────── {de, en} ───────────  parse answer  ◀──
 └─ countdown + retry on 429
```

- `src/lib/readability.ts` – syllable counting, sentence splitting, Amstad and Flesch formulas.
- `src/lib/prompt.ts` – the prompt and the parser for the AI answer.
- `src/lib/convert.ts` – splits long texts, calls the API, retries, falls back to Google Translate.
- `netlify/functions/simplify.ts` – the serverless API.

## Run it locally

```bash
npm install
npm run dev      # app + API on http://localhost:5173
npm test         # unit tests
npm run build    # production build in dist/
```

Optional: set `POLLINATIONS_KEY` to use a Pollinations API key instead of the free tier.

## Deploy

Connect the repository to Netlify (or run `netlify deploy --prod`). `netlify.toml` sets the build command,
and the function is picked up from `netlify/functions`.

## Limits

AI output can contain mistakes. Always check important texts (legal or official letters) against the original.
