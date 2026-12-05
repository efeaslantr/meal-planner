import { describe, expect, it } from 'vitest'
import { entryColumns, rowToEntry, rowsToPlan, type EntryRow } from './planRepo'

const chicken = { id: 3, source: 'usda' as const, source_id: '171477', name: 'Chicken breast', brand: null, kcal_per_100g: 165, protein_per_100g: 31, carbs_per_100g: 0, fat_per_100g: 3.6 }
const base = { food_id: null, recipe_id: null, amount_g: null, servings: null, position: 0 }

describe('rowToEntry', () => {
  it('maps a food entry', () => {
    expect(rowToEntry({ ...base, id: 5, meal_type: 'lunch', food_id: 3, amount_g: '150.0' as unknown as number })).toEqual({
      id: '5',
      meal: 'lunch',
      kind: 'food',
      foodId: '3',
      grams: 150,
    })
  })
  it('maps a recipe entry', () => {
    expect(rowToEntry({ ...base, id: 6, meal_type: 'dinner', recipe_id: 12, servings: 1.5 })).toEqual({ id: '6', meal: 'dinner', kind: 'recipe', recipeId: '12', servings: 1.5 })
  })
  it('skips a row that is neither', () => {
    expect(rowToEntry({ ...base, id: 7, meal_type: 'snack' })).toBeNull()
  })
})

describe('rowsToPlan', () => {
  it('groups by day, keeps order and collects foods', () => {
    const rows: EntryRow[] = [
      { ...base, id: 9, meal_type: 'dinner', recipe_id: 12, servings: 1, position: 1 },
      { ...base, id: 8, meal_type: 'lunch', food_id: 3, amount_g: 200, position: 0, foods: chicken },
    ]
    const { plan, foods } = rowsToPlan([
      { date: '2026-12-07', meal_entries: rows },
      { date: '2026-12-08', meal_entries: [] },
    ])
    expect(plan['2026-12-07'].map((e) => e.id)).toEqual(['8', '9'])
    expect(plan['2026-12-08']).toEqual([])
    expect(foods.map((f) => f.id)).toEqual(['3'])
  })
})

describe('entryColumns', () => {
  it('sets grams for a food and leaves recipe columns empty', () => {
    expect(entryColumns({ meal: 'breakfast', kind: 'food', foodId: '3', grams: 120 })).toEqual({
      meal_type: 'breakfast',
      food_id: 3,
      amount_g: 120,
      recipe_id: null,
      servings: null,
    })
  })
  it('sets servings for a recipe and leaves food columns empty', () => {
    expect(entryColumns({ meal: 'dinner', kind: 'recipe', recipeId: '12', servings: 2 })).toEqual({
      meal_type: 'dinner',
      recipe_id: 12,
      servings: 2,
      food_id: null,
      amount_g: null,
    })
  })
})
