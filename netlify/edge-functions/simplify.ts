import { buildPrompt } from '../../src/lib/prompt.ts'

const AI_URL = 'https://text.pollinations.ai/openai'
const MAX_INPUT = 5000

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/**
 * POST /api/simplify {text, level} -> server-sent events from the AI (OpenAI format).
 * Runs on the server because the AI service blocks direct browser requests.
 * An edge function is used because it can stream for longer than a normal function's 10 s limit.
 */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405)
  const { text, level } = (await req.json().catch(() => ({}))) as { text?: unknown; level?: unknown }
  if (typeof text !== 'string' || !text.trim()) return json({ error: 'No text' }, 400)
  if (text.length > MAX_INPUT) return json({ error: `Text is longer than ${MAX_INPUT} characters` }, 413)

  const res = await fetch(AI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      temperature: 0.2,
      stream: true,
      messages: [
        { role: 'system', content: buildPrompt(level === 'A2' ? 'A2' : 'B1') },
        { role: 'user', content: text },
      ],
    }),
  })
  if (res.status === 402 || res.status === 429) {
    const retryAfter = Number((await res.text()).match(/Retry after (\d+)/)?.[1] ?? 15)
    return json({ error: 'The AI is busy', retryAfter }, 429)
  }
  if (!res.ok || !res.body) return json({ error: `AI service error ${res.status}` }, 502)
  return new Response(res.body, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } })
}

export const config = { path: '/api/simplify' }
