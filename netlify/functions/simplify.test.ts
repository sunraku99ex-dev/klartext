import { afterEach, describe, expect, it, vi } from 'vitest'
import handler from './simplify.ts'

const post = (body: unknown) =>
  handler(new Request('http://x/api/simplify', { method: 'POST', body: JSON.stringify(body) }))

afterEach(() => vi.unstubAllGlobals())

describe('simplify API', () => {
  it('rejects empty text', async () => {
    expect((await post({ text: ' ' })).status).toBe(400)
  })

  it('returns both texts', async () => {
    const answer = '===DE===\nEinfach.\n===EN===\nSimple.'
    vi.stubGlobal('fetch', async () => Response.json({ choices: [{ message: { content: answer } }] }))
    expect(await (await post({ text: 'Kompliziert.', level: 'B1' })).json()).toEqual({ de: 'Einfach.', en: 'Simple.' })
  })

  it('passes on the wait time when the free AI is busy', async () => {
    vi.stubGlobal('fetch', async () => new Response('Free limit reached. Retry after 31s', { status: 402 }))
    const res = await post({ text: 'Hallo' })
    expect(res.status).toBe(429)
    expect(((await res.json()) as { retryAfter: number }).retryAfter).toBe(31)
  })
})
