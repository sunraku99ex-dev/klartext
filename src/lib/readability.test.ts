import { describe, expect, it } from 'vitest'
import { analyze, countSyllables, sentences } from './readability'

describe('countSyllables', () => {
  it('counts German vowel groups', () => {
    expect(countSyllables('Haus', 'de')).toBe(1)
    expect(countSyllables('Kündigungsfrist', 'de')).toBe(4)
    expect(countSyllables('Einkommensnachweise', 'de')).toBe(6)
  })
  it('handles the silent English e', () => {
    expect(countSyllables('make', 'en')).toBe(1)
    expect(countSyllables('translated', 'en')).toBe(2)
  })
})

describe('analyze', () => {
  it('splits sentences on punctuation and new lines', () => {
    expect(sentences('Das ist gut. Wirklich!\nNeue Zeile')).toHaveLength(3)
  })
  it('rates short simple text easier than officialese', () => {
    const simple = analyze('Ihr Antrag ist noch nicht fertig. Bitte schicken Sie uns Ihre Papiere.', 'de')!
    const hard = analyze(
      'Ihr Antrag auf Gewährung von Wohngeld kann aufgrund unvollständiger Unterlagen derzeit nicht abschließend bearbeitet werden.',
      'de',
    )!
    expect(simple.score).toBeGreaterThan(hard.score)
    expect(hard.hardWords).toContain('unvollständiger')
  })
  it('returns null for empty text', () => {
    expect(analyze('  ', 'de')).toBeNull()
  })
})
