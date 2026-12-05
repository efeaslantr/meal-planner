/**
 * Vercel Function: delete your own account (roadmap phase G, GDPR right to erasure).
 *
 *   DELETE /api/account   (Authorization: Bearer <Supabase access token>)
 *
 * Deleting a user needs the Supabase service key, which must never reach the browser, so it happens here.
 * Every table references auth.users with `on delete cascade`, so the profile, targets, custom foods,
 * recipes and meal plan go with it.
 *
 * Self-contained on purpose: Vercel compiles each file in /api on its own.
 */
import { createClient } from '@supabase/supabase-js'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

function env(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Server is missing the ${name} setting`)
  return v
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'DELETE') return json({ error: 'Method not allowed' }, 405)
    try {
      const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
      if (!token) return json({ error: 'Please sign in again.' }, 401)
      const admin = createClient(env('VITE_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
      // The token decides who is deleted; the request can never name another user.
      const { data, error } = await admin.auth.getUser(token)
      if (error || !data.user) return json({ error: 'Please sign in again.' }, 401)
      const del = await admin.auth.admin.deleteUser(data.user.id)
      if (del.error) throw del.error
      return json({ deleted: true })
    } catch (e) {
      console.error(e)
      return json({ error: e instanceof Error ? e.message : 'Server error' }, 500)
    }
  },
}
