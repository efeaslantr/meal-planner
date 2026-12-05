import type { SupabaseClient } from '@supabase/supabase-js'
import type { DateKey, Food, MealEntry, MealType, NewMealEntry } from '../data/types'
import { rowToFood, type FoodRow } from './foodsRepo'

/** Reads and writes rows in `meal_plans` (one per user per day) and `meal_entries`. RLS keeps each user to their own. */

export type EntryRow = {
  id: number
  meal_type: MealType
  food_id: number | null
  recipe_id: number | null
  amount_g: number | null
  servings: number | null
  position: number
  foods?: FoodRow | null
}
export type PlanRow = { date: DateKey; meal_entries: EntryRow[] }

export function rowToEntry(r: EntryRow): MealEntry | null {
  if (r.food_id !== null && r.amount_g !== null) return { id: String(r.id), meal: r.meal_type, kind: 'food', foodId: String(r.food_id), grams: Number(r.amount_g) }
  if (r.recipe_id !== null && r.servings !== null)
    return { id: String(r.id), meal: r.meal_type, kind: 'recipe', recipeId: String(r.recipe_id), servings: Number(r.servings) }
  return null
}

/** Turns plan rows into entries per day, plus the foods those entries use. */
export function rowsToPlan(rows: PlanRow[]): { plan: Record<DateKey, MealEntry[]>; foods: Food[] } {
  const plan: Record<DateKey, MealEntry[]> = {}
  const foods: Food[] = []
  for (const day of rows) {
    const sorted = [...(day.meal_entries ?? [])].sort((a, b) => a.position - b.position || a.id - b.id)
    plan[day.date] = sorted.flatMap((r) => {
      if (r.foods) foods.push(rowToFood(r.foods))
      const e = rowToEntry(r)
      return e ? [e] : []
    })
  }
  return { plan, foods }
}

/** The columns to insert for an entry: grams for a food, servings for a recipe, never both. */
export function entryColumns(entry: NewMealEntry) {
  return entry.kind === 'food'
    ? { meal_type: entry.meal, food_id: Number(entry.foodId), amount_g: entry.grams, recipe_id: null, servings: null }
    : { meal_type: entry.meal, recipe_id: Number(entry.recipeId), servings: entry.servings, food_id: null, amount_g: null }
}

/** Loads every planned day from `from` to `to` (inclusive). Days with no row are simply missing. */
export async function loadPlan(db: SupabaseClient, userId: string, from: DateKey, to: DateKey) {
  const { data, error } = await db
    .from('meal_plans')
    .select('date, meal_entries(id, meal_type, food_id, recipe_id, amount_g, servings, position, foods(*, food_portions(label, grams)))')
    .eq('user_id', userId)
    .gte('date', from)
    .lte('date', to)
  if (error) throw error
  return rowsToPlan(data as unknown as PlanRow[])
}

/** Adds an entry to a day, creating that day's plan row first if needed. Returns the new entry id. */
export async function insertEntry(db: SupabaseClient, userId: string, date: DateKey, entry: NewMealEntry, position: number): Promise<string> {
  const plan = await db.from('meal_plans').upsert({ user_id: userId, date }, { onConflict: 'user_id,date' }).select('id').single()
  if (plan.error) throw plan.error
  const { data, error } = await db
    .from('meal_entries')
    .insert({ meal_plan_id: (plan.data as { id: number }).id, position, ...entryColumns(entry) })
    .select('id')
    .single()
  if (error) throw error
  return String((data as { id: number }).id)
}

export async function deleteEntry(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('meal_entries').delete().eq('id', Number(id))
  if (error) throw error
}
