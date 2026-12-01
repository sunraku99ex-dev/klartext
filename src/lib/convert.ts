import { parseAnswer, splitAnswer, type Level } from './prompt'

export type { Level }

export interface Converted {
  de: string
  en: string
  /** true when some part could not be simplified and its English came from Google Translate */
  fallback: boolean
}

export const FAILED_PART = '[This part could not be simplified – please try again.]'
const MAX_CHUNK = 4000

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

type Parts = { de: string; en: string }

/** Reads the server-sent events and reports the text so far after every piece. */
async function readStream(res: Response, onText: (text: string) => void): Promise<string> {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text
    buffer += value
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines) {
      if (!line.startsWith('data:') || line.includes('[DONE]')) continue
      const delta = JSON.parse(line.slice(5)).choices?.[0]?.delta?.content
      if (delta) {
        text += delta
        onText(text)
      }
    }
  }
}

async function simplify(text: string, level: Level, onStatus: (s: string) => void, onPartial: (p: Parts) => void): Promise<Parts> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch('api/simplify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, level }),
    })
    if (res.ok) return parseAnswer(await readStream(res, (t) => onPartial(splitAnswer(t))))
    const data = await res.json()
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

export async function convert(
  text: string,
  level: Level,
  onStatus: (s: string) => void,
  onPartial: (c: Converted) => void,
): Promise<Converted> {
  const chunks = splitIntoChunks(text)
  const de: string[] = []
  const en: string[] = []
  let fallback = false
  const join = (extra?: Parts): Converted => ({
    de: [...de, extra?.de ?? ''].filter(Boolean).join('\n\n'),
    en: [...en, extra?.en ?? ''].filter(Boolean).join('\n\n'),
    fallback,
  })
  for (const [i, chunk] of chunks.entries()) {
    const prefix = chunks.length > 1 ? `Part ${i + 1} of ${chunks.length}: ` : ''
    onStatus(prefix + 'writing…')
    try {
      const r = await simplify(chunk, level, (s) => onStatus(prefix + s), (p) => onPartial(join(p)))
      de.push(r.de)
      en.push(r.en)
    } catch {
      fallback = true
      de.push(FAILED_PART)
      en.push(await googleTranslate(chunk))
    }
    onPartial(join())
  }
  return join()
}
