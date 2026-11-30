export type Level = 'A2' | 'B1'

export function buildPrompt(level: Level): string {
  const simple =
    level === 'A2'
      ? 'Leichte Sprache (CEFR A2): one statement per sentence, at most 10 words per sentence, only very common words, no passive voice, no genitive, no subjunctive.'
      : 'Einfache Sprache (CEFR B1): short clear sentences (at most 15 words), common words, active voice.'
  return `You make German text easy to understand.

Task 1 - Simple German: rewrite the text in ${simple}
Split long sentences. Replace long compound nouns, officialese and foreign words with simple words.
If a hard term must stay, explain it briefly in the same sentence.

Task 2 - English: translate the meaning of the text into clear, natural plain English.

For both tasks: keep every fact (names, places, dates, numbers, amounts, deadlines).
Keep the paragraphs, headings and bullet points. Do not add opinions or new information.
Answer in exactly this format and nothing else:
===DE===
(simple German)
===EN===
(English)`
}

export function parseAnswer(answer: string): { de: string; en: string } {
  const m = answer.match(/===\s*DE\s*===\s*([\s\S]*?)===\s*EN\s*===\s*([\s\S]*)/)
  if (!m) throw new Error('The AI answer had an unexpected format')
  return { de: m[1].trim(), en: m[2].trim() }
}
