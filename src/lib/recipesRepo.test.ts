import { describe, expect, it } from 'vitest'
import { ingredientRows, isSavedId, rowToRecipe, type RecipeRow } from './recipesRepo'

const lentils = { id: 7, source: 'usda' as const, source_id: '172420', name: 'Lentils, red', brand: null, kcal_per_100g: 358, protein_per_100g: 24, carbs_per_100g: 63, fat_per_100g: 2.2, food_portions: [{ label: '1 cup', grams: 192 }] }
const oil = { id: 9, source: 'custom' as const, source_id: null, name: 'Olive oil', brand: null, kcal_per_100g: 884, protein_per_100g: 0, carbs_per_100g: 0, fat_per_100g: 100 }

describe('rowToRecipe', () => {
  const row: RecipeRow = {
    id: 12,
    name: 'Lentil soup',
    servings: '4' as unknown as number, // numeric columns can come back as strings
    recipe_ingredients: [
      { food_id: 9, amount_g: 30, position: 1, foods: oil },
      { food_id: 7, amount_g: 200, position: 0, foods: lentils },
    ],
  }

  it('maps ids to strings, numbers to numbers and keeps editor order', () => {
    const { recipe } = rowToRecipe(row)
    expect(recipe).toEqual({ id: '12', name: 'Lentil soup', servings: 4, ingredients: [{ foodId: '7', grams: 200 }, { foodId: '9', grams: 30 }] })
  })

  it('returns the foods the ingredients use', () => {
    const { foods } = rowToRecipe(row)
    expect(foods.map((f) => f.id)).toEqual(['7', '9'])
    expect(foods[0].portions).toEqual([{ label: '1 cup', grams: 192 }])
  })

  it('copes with a recipe without ingredients', () => {
    expect(rowToRecipe({ id: 1, name: 'x', servings: 1, recipe_ingredients: [] }).recipe.ingredients).toEqual([])
  })
})

describe('ingredientRows', () => {
  it('numbers positions in order and drops empty amounts', () => {
    const rows = ingredientRows(12, {
      id: '12',
      name: 'Soup',
      servings: 4,
      ingredients: [
        { foodId: '7', grams: 200 },
        { foodId: '8', grams: 0 },
        { foodId: '9', grams: 30 },
      ],
    })
    expect(rows).toEqual([
      { recipe_id: 12, food_id: 7, amount_g: 200, position: 0 },
      { recipe_id: 12, food_id: 9, amount_g: 30, position: 1 },
    ])
  })
})

describe('isSavedId', () => {
  it('tells database ids from browser drafts', () => {
    expect(isSavedId('42')).toBe(true)
    expect(isSavedId('recipe-abc123')).toBe(false)
  })
})
