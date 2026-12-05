import type { SupabaseClient } from '@supabase/supabase-js'

/** Everything stored about one user, read through RLS, for "Export my data" (GDPR right of access / portability). */
export async function exportAccount(db: SupabaseClient, userId: string, email: string | null) {
  const [profile, targets, foods, recipes, plans] = await Promise.all([
    db.from('profiles').select('*').eq('id', userId).maybeSingle(),
    db.from('daily_targets').select('*').eq('user_id', userId).order('valid_from'),
    db.from('foods').select('*, food_portions(label, grams)').eq('owner_id', userId).order('created_at'),
    db.from('recipes').select('*, recipe_ingredients(food_id, amount_g, position, foods(name))').eq('owner_id', userId).order('created_at'),
    db
      .from('meal_plans')
      .select('date, meal_entries(meal_type, food_id, recipe_id, amount_g, servings, position, created_at, foods(name), recipes(name))')
      .eq('user_id', userId)
      .order('date'),
  ])
  for (const r of [profile, targets, foods, recipes, plans]) if (r.error) throw r.error
  return {
    exportedAt: new Date().toISOString(),
    account: { id: userId, email },
    profile: profile.data,
    dailyTargets: targets.data,
    customFoods: foods.data,
    recipes: recipes.data,
    mealPlans: plans.data,
  }
}

/** Asks our server function to delete the signed-in user; the database removes all their rows with it (on delete cascade). */
export async function deleteAccountRequest(accessToken: string): Promise<void> {
  const res = await fetch('/api/account', { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `Could not delete the account (${res.status})`)
  }
}

/** Starts a file download in the browser. */
export function downloadJson(filename: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
