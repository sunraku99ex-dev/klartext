export type Lang = 'de' | 'en'

export interface Stats {
  words: number
  sentences: number
  wordsPerSentence: number
  syllablesPerWord: number
  score: number
  label: string
  hardWords: string[]
}

const VOWELS = { de: /[aeiouyäöü]+/g, en: /[aeiouy]+/g }
const HARD_WORD_LENGTH = 13

export function countSyllables(word: string, lang: Lang): number {
  let w = word.toLowerCase().replace(/[^a-zäöüß]/g, '')
  if (!w) return 0
  if (lang === 'en' && w.length > 3) w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '')
  return Math.max(1, (w.match(VOWELS[lang]) ?? []).length)
}

export function words(text: string): string[] {
  return text.match(/[A-Za-zÄÖÜäöüß]+(?:[-'][A-Za-zÄÖÜäöüß]+)*/g) ?? []
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?:;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0)
}

const LABELS: [number, string][] = [
  [90, 'Very easy'],
  [80, 'Easy'],
  [70, 'Fairly easy'],
  [60, 'Standard'],
  [50, 'Fairly difficult'],
  [30, 'Difficult'],
  [0, 'Very difficult'],
]

/**
 * Reading ease from 0 (very hard) to 100 (very easy).
 * German uses the Amstad formula, English the original Flesch formula.
 */
export function analyze(text: string, lang: Lang): Stats | null {
  const ws = words(text)
  if (ws.length === 0) return null
  const sentenceCount = Math.max(1, sentences(text).length)
  const syllables = ws.reduce((sum, w) => sum + countSyllables(w, lang), 0)
  const asl = ws.length / sentenceCount
  const asw = syllables / ws.length
  const raw = lang === 'de' ? 180 - asl - 58.5 * asw : 206.835 - 1.015 * asl - 84.6 * asw
  const score = Math.round(Math.min(100, Math.max(0, raw)))
  const hardWords = [...new Set(ws.filter((w) => w.replace(/-/g, '').length >= HARD_WORD_LENGTH))]
  return {
    words: ws.length,
    sentences: sentenceCount,
    wordsPerSentence: Math.round(asl * 10) / 10,
    syllablesPerWord: Math.round(asw * 100) / 100,
    score,
    label: LABELS.find(([min]) => score >= min)![1],
    hardWords,
  }
}
