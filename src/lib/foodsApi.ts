import type { Food } from '../data/types'
import { supabase } from './supabase'

/** Calls our own /api/foods function (see api/foods.ts), which talks to USDA on the server. */

async function authHeader(): Promise<Record<string, string>> {
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } }
  const token = data.session?.access_token
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function readError(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: string } | null
  return body?.error ?? `Request failed (${res.status})`
}

export async function searchUsda(q: string, signal?: AbortSignal): Promise<Food[]> {
  const res = await fetch(`/api/foods?q=${encodeURIComponent(q)}`, { headers: await authHeader(), signal })
  if (!res.ok) throw new Error(await readError(res))
  const data = (await res.json()) as { foods: Food[] }
  return data.foods
}

/** Saves a USDA search result into our database (once, shared by everyone) and returns it with its database id. */
export async function saveUsda(sourceId: string): Promise<Food> {
  const res = await fetch('/api/foods', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeader()) },
    body: JSON.stringify({ fdcId: Number(sourceId) }),
  })
  if (!res.ok) throw new Error(await readError(res))
  const data = (await res.json()) as { food: Food }
  return data.food
}
