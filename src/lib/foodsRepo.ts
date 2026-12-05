import type { SupabaseClient } from '@supabase/supabase-js'
import type { Food } from '../data/types'

/** Reads and writes rows in the `foods` and `food_portions` tables. */

export type FoodRow = {
  id: number
  source: 'usda' | 'off' | 'custom'
  source_id: string | null
  name: string
  brand: string | null
  kcal_per_100g: number
  protein_per_100g: number
  carbs_per_100g: number
  fat_per_100g: number
  food_portions?: { label: string; grams: number }[]
}

export function rowToFood(r: FoodRow): Food {
  return {
    id: String(r.id),
    source: r.source,
    ...(r.source_id ? { sourceId: r.source_id } : {}),
    name: r.name,
    ...(r.brand ? { brand: r.brand } : {}),
    per100g: { kcal: Number(r.kcal_per_100g), protein: Number(r.protein_per_100g), carbs: Number(r.carbs_per_100g), fat: Number(r.fat_per_100g) },
    portions: (r.food_portions ?? []).map((p) => ({ label: p.label, grams: Number(p.grams) })),
  }
}

export async function loadCustomFoods(db: SupabaseClient, userId: string): Promise<Food[]> {
  const { data, error } = await db.from('foods').select('*, food_portions(label, grams)').eq('owner_id', userId).order('created_at', { ascending: false })
  if (error) throw error
  return (data as FoodRow[]).map(rowToFood)
}

export async function insertCustomFood(db: SupabaseClient, userId: string, food: Omit<Food, 'id' | 'source'>): Promise<Food> {
  const { data, error } = await db
    .from('foods')
    .insert({
      source: 'custom',
      owner_id: userId,
      name: food.name,
      kcal_per_100g: food.per100g.kcal,
      protein_per_100g: food.per100g.protein,
      carbs_per_100g: food.per100g.carbs,
      fat_per_100g: food.per100g.fat,
    })
    .select('*')
    .single()
  if (error) throw error
  return rowToFood(data as FoodRow)
}
