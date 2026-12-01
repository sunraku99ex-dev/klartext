import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from '../../netlify/edge-functions/simplify.ts'

const post = (body: unknown) =>
  handler(new Request('http://x/api/simplify', { method: 'POST', body: JSON.stringify(body) }))

afterEach(() => vi.unstubAllGlobals())

describe('simplify API', () => {
  it('rejects empty text', async () => {
    expect((await post({ text: ' ' })).status).toBe(400)
  })

  it('streams the AI answer through', async () => {
    const sse = 'data: {"choices":[{"delta":{"content":"Hallo"}}]}\n\n'
    vi.stubGlobal('fetch', async () => new Response(sse, { headers: { 'Content-Type': 'text/event-stream' } }))
    const res = await post({ text: 'Kompliziert.', level: 'B1' })
    expect(res.headers.get('Content-Type')).toBe('text/event-stream')
    expect(await res.text()).toBe(sse)
  })

  it('passes on the wait time when the free AI is busy', async () => {
    vi.stubGlobal('fetch', async () => new Response('Free limit reached. Retry after 31s', { status: 402 }))
    const res = await post({ text: 'Hallo' })
    expect(res.status).toBe(429)
    expect(((await res.json()) as { retryAfter: number }).retryAfter).toBe(31)
  })
})
