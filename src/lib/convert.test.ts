import { describe, expect, it } from 'vitest'
import { splitIntoChunks } from './convert'
import { parseAnswer, splitAnswer } from './prompt'

describe('parseAnswer', () => {
  it('reads both parts', () => {
    expect(parseAnswer('===DE===\nDas ist einfach.\n===EN===\nThis is easy.')).toEqual({
      de: 'Das ist einfach.',
      en: 'This is easy.',
    })
  })
  it('rejects other formats', () => {
    expect(() => parseAnswer('Hallo')).toThrow()
  })
})

describe('splitAnswer', () => {
  it('shows German while English has not started', () => {
    expect(splitAnswer('===DE===\nDas ist ein')).toEqual({ de: 'Das ist ein', en: '' })
  })
  it('hides a half-written marker', () => {
    expect(splitAnswer('===DE===\nFertig.\n===E')).toEqual({ de: 'Fertig.', en: '' })
  })
  it('is empty before the first marker', () => {
    expect(splitAnswer('==')).toEqual({ de: '', en: '' })
  })
})

describe('splitIntoChunks', () => {
  it('keeps short text in one chunk', () => {
    expect(splitIntoChunks('a\n\nb')).toEqual(['a\n\nb'])
  })
  it('splits long text at paragraphs', () => {
    const para = 'x'.repeat(2500)
    expect(splitIntoChunks([para, para, para].join('\n\n'))).toHaveLength(3)
  })
})
