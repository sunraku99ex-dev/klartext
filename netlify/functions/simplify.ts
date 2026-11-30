import { buildPrompt, parseAnswer, type Level } from '../../src/lib/prompt.ts'

const AI_URL = 'https://text.pollinations.ai/openai'
const MAX_INPUT = 2500

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/**
 * POST /api/simplify {text, level} -> {de, en}
 * Runs on the server because the AI service blocks direct browser requests.
 */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)
  const { text, level } = (await req.json().catch(() => ({}))) as { text?: unknown; level?: unknown }
  if (typeof text !== 'string' || !text.trim()) return json({ error: 'No text' }, 400)
  if (text.length > MAX_INPUT) return json({ error: `Text is longer than ${MAX_INPUT} characters` }, 413)

  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (process.env.POLLINATIONS_KEY) headers.Authorization = `Bearer ${process.env.POLLINATIONS_KEY}`
  const res = await fetch(AI_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: 'openai',
      temperature: 0.2,
      messages: [
        { role: 'system', content: buildPrompt(level === 'A2' ? 'A2' : ('B1' as Level)) },
        { role: 'user', content: text },
      ],
    }),
  })
  if (res.status === 402 || res.status === 429) {
    const retryAfter = Number((await res.text()).match(/Retry after (\d+)/)?.[1] ?? 15)
    return json({ error: 'The AI is busy', retryAfter }, 429)
  }
  if (!res.ok) return json({ error: `AI service error ${res.status}` }, 502)
  try {
    const data = (await res.json()) as { choices: { message: { content: string } }[] }
    return json(parseAnswer(data.choices[0].message.content))
  } catch (e) {
    return json({ error: (e as Error).message }, 502)
  }
}

export const config = { path: '/api/simplify' }
