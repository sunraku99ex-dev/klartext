import type { Level } from './prompt'

export type { Level }

export interface Converted {
  de: string
  en: string
  /** true when some part could not be simplified and its English came from Google Translate */
  fallback: boolean
}

export const FAILED_PART = '[This part could not be simplified – please try again.]'
const MAX_CHUNK = 1800

/** Splits at blank lines so each request stays small. */
export function splitIntoChunks(text: string, max = MAX_CHUNK): string[] {
  const chunks: string[] = []
  let current = ''
  for (const para of text.trim().split(/\n\s*\n/)) {
    if (current && current.length + para.length > max) {
      chunks.push(current)
      current = ''
    }
    current += (current ? '\n\n' : '') + para
  }
  if (current) chunks.push(current)
  return chunks
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function simplify(text: string, level: Level, onStatus: (s: string) => void): Promise<{ de: string; en: string }> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('api/simplify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, level }),
    })
    const data = await res.json()
    if (res.ok) return data
    if (res.status !== 429 || attempt >= 4) throw new Error(data.error ?? `Error ${res.status}`)
    // The free AI tier allows about one reply every 45 s; the API says how long to wait.
    for (let wait = data.retryAfter + 2; wait > 0; wait--) {
      onStatus(`The free AI is busy – trying again in ${wait} s`)
      await sleep(1000)
    }
  }
}

export async function googleTranslate(text: string): Promise<string> {
  const url =
    'https://translate.googleapis.com/translate_a/single?client=gtx&sl=de&tl=en&dt=t&q=' +
    encodeURIComponent(text)
  const data = await (await fetch(url)).json()
  return (data[0] as [string][]).map((s) => s[0]).join('').replace(/\u200b/g, '')
}

export async function convert(text: string, level: Level, onStatus: (s: string) => void): Promise<Converted> {
  const chunks = splitIntoChunks(text)
  const de: string[] = []
  const en: string[] = []
  let fallback = false
  for (const [i, chunk] of chunks.entries()) {
    const prefix = chunks.length > 1 ? `Part ${i + 1} of ${chunks.length}: ` : ''
    onStatus(prefix + 'simplifying and translating…')
    try {
      const r = await simplify(chunk, level, (s) => onStatus(prefix + s))
      de.push(r.de)
      en.push(r.en)
    } catch {
      fallback = true
      de.push(FAILED_PART)
      en.push(await googleTranslate(chunk))
    }
  }
  return { de: de.join('\n\n'), en: en.join('\n\n'), fallback }
}
