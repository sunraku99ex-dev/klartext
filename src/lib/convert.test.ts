import { describe, expect, it } from 'vitest'
import { splitIntoChunks } from './convert'
import { parseAnswer } from './prompt'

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

describe('splitIntoChunks', () => {
  it('keeps short text in one chunk', () => {
    expect(splitIntoChunks('a\n\nb')).toEqual(['a\n\nb'])
  })
  it('splits long text at paragraphs', () => {
    const para = 'x'.repeat(1000)
    expect(splitIntoChunks([para, para, para].join('\n\n'))).toHaveLength(3)
  })
})
