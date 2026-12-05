import { describe, expect, it } from 'vitest'
import handler from '../api/account'

describe('DELETE /api/account', () => {
  it('only accepts DELETE', async () => {
    const res = await handler.fetch(new Request('http://x/api/account', { method: 'POST' }))
    expect(res.status).toBe(405)
  })
  it('needs a sign-in token', async () => {
    const res = await handler.fetch(new Request('http://x/api/account', { method: 'DELETE' }))
    expect(res.status).toBe(401)
  })
})
