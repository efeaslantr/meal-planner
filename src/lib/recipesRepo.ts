import type { SupabaseClient } from '@supabase/supabase-js'
import type { Food, Recipe } from '../data/types'
import { rowToFood, type FoodRow } from './foodsRepo'

/** Reads and writes rows in the `recipes` and `recipe_ingredients` tables. RLS keeps each user to their own recipes. */

type IngredientRow = { food_id: number; amount_g: number; position: number; foods: FoodRow | null }
export type RecipeRow = { id: number; name: string; servings: number; recipe_ingredients: IngredientRow[] }

const SELECT = 'id, name, servings, recipe_ingredients(food_id, amount_g, position, foods(*, food_portions(label, grams)))'

/** Turns database rows into a recipe plus the foods its ingredients use (so their macros are known). */
export function rowToRecipe(r: RecipeRow): { recipe: Recipe; foods: Food[] } {
  const ings = [...(r.recipe_ingredients ?? [])].sort((a, b) => a.position - b.position)
  return {
    recipe: {
      id: String(r.id),
      name: r.name,
      servings: Number(r.servings),
      ingredients: ings.map((i) => ({ foodId: String(i.food_id), grams: Number(i.amount_g) })),
    },
    foods: ings.flatMap((i) => (i.foods ? [rowToFood(i.foods)] : [])),
  }
}

/** Ingredient rows to insert for a recipe, in the order shown in the editor. */
export function ingredientRows(recipeId: number, recipe: Recipe) {
  return recipe.ingredients
    .filter((i) => i.grams > 0)
    .map((i, position) => ({ recipe_id: recipeId, food_id: Number(i.foodId), amount_g: i.grams, position }))
}

/** True when the id came from the database (a number), not from a draft made in the browser. */
export const isSavedId = (id: string) => /^\d+$/.test(id)

export async function loadRecipes(db: SupabaseClient, userId: string): Promise<{ recipes: Recipe[]; foods: Food[] }> {
  const { data, error } = await db.from('recipes').select(SELECT).eq('owner_id', userId).order('updated_at', { ascending: false })
  if (error) throw error
  const parts = (data as unknown as RecipeRow[]).map(rowToRecipe)
  return { recipes: parts.map((p) => p.recipe), foods: parts.flatMap((p) => p.foods) }
}

/**
 * Creates or updates a recipe. Ingredients are replaced as a set: old rows are deleted, the current list inserted.
 * Returns the recipe with its database id.
 */
export async function saveRecipeRow(db: SupabaseClient, userId: string, recipe: Recipe): Promise<Recipe> {
  const fields = { name: recipe.name, servings: recipe.servings }
  let id: number
  if (isSavedId(recipe.id)) {
    id = Number(recipe.id)
    const { error } = await db.from('recipes').update(fields).eq('id', id)
    if (error) throw error
    const del = await db.from('recipe_ingredients').delete().eq('recipe_id', id)
    if (del.error) throw del.error
  } else {
    const { data, error } = await db.from('recipes').insert({ ...fields, owner_id: userId }).select('id').single()
    if (error) throw error
    id = (data as { id: number }).id
  }
  const rows = ingredientRows(id, recipe)
  if (rows.length) {
    const { error } = await db.from('recipe_ingredients').insert(rows)
    if (error) throw error
  }
  return { ...recipe, id: String(id), ingredients: rows.map((r) => ({ foodId: String(r.food_id), grams: r.amount_g })) }
}

export async function deleteRecipeRow(db: SupabaseClient, id: string): Promise<void> {
  const { error } = await db.from('recipes').delete().eq('id', Number(id))
  if (error) throw error
}
