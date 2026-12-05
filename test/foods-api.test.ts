import { describe, expect, it } from 'vitest'
import { macrosPer100g, normalise, portionsOf, tidyName, type UsdaFood } from '../api/foods'

// Shapes follow FoodData Central: search results use nutrientId/value, food details use nutrient.id/amount.

const searchResult: UsdaFood = {
  fdcId: 171477,
  description: 'Chicken, broilers or fryers, breast, meat only, cooked, roasted',
  dataType: 'SR Legacy',
  foodNutrients: [
    { nutrientId: 1003, unitName: 'G', value: 31.02 },
    { nutrientId: 1004, unitName: 'G', value: 3.57 },
    { nutrientId: 1005, unitName: 'G', value: 0 },
    { nutrientId: 1062, unitName: 'kJ', value: 690 },
    { nutrientId: 1008, unitName: 'KCAL', value: 165 },
  ],
}

const foundationDetail: UsdaFood = {
  fdcId: 2346393,
  description: 'Oats, whole grain, rolled, old fashioned',
  dataType: 'Foundation',
  foodNutrients: [
    { amount: 13.5, nutrient: { id: 1003, unitName: 'g' } },
    { amount: 5.89, nutrient: { id: 1004, unitName: 'g' } },
    { amount: 68.7, nutrient: { id: 1005, unitName: 'g' } },
    { amount: 1580, nutrient: { id: 2048, unitName: 'kJ' } },
    { amount: 379, nutrient: { id: 2047, unitName: 'kcal' } },
  ],
  foodPortions: [
    { gramWeight: 40, amount: 0.5, measureUnit: { name: 'cup' }, portionDescription: '' },
    { gramWeight: 81, amount: 1, measureUnit: { name: 'undetermined' }, modifier: 'cup', portionDescription: 'Quantity not specified' },
    { gramWeight: 0, amount: 1, measureUnit: { name: 'tbsp' } },
  ],
}

const branded: UsdaFood = {
  fdcId: 1943515,
  description: 'CHEESE',
  dataType: 'Branded',
  brandOwner: 'Ferndale Farmstead LLC',
  servingSize: 28.4,
  servingSizeUnit: 'g',
  householdServingFullText: '1 oz',
  foodNutrients: [
    { nutrientId: 1003, unitName: 'G', value: 21.4 },
    { nutrientId: 1004, unitName: 'G', value: 28.6 },
    { nutrientId: 1005, unitName: 'G', value: 3.57 },
    { nutrientId: 1008, unitName: 'KCAL', value: 357 },
  ],
}

describe('USDA normalising', () => {
  it('reads kcal and macros from a search result and ignores kJ', () => {
    expect(macrosPer100g(searchResult)).toEqual({ kcal: 165, protein: 31.02, carbs: 0, fat: 3.57 })
  })

  it('falls back to Atwater kcal for Foundation foods, skipping a kJ row with the same id family', () => {
    expect(macrosPer100g(foundationDetail)?.kcal).toBe(379)
  })

  it('computes kcal from macros (4/4/9) when no energy value is given', () => {
    const f: UsdaFood = { fdcId: 1, description: 'x', foodNutrients: [{ nutrientId: 1003, value: 10 }, { nutrientId: 1005, value: 10 }, { nutrientId: 1004, value: 10 }] }
    expect(macrosPer100g(f)?.kcal).toBe(170)
  })

  it('returns null when there is no nutrition data at all', () => {
    expect(normalise({ fdcId: 1, description: 'Water bottle', foodNutrients: [] })).toBeNull()
  })

  it('builds readable portion labels and skips zero-gram portions', () => {
    expect(portionsOf(foundationDetail)).toEqual([
      { label: '0.5 cup', grams: 40 },
      { label: '1 cup', grams: 81 },
    ])
  })

  it('adds the label serving for branded foods', () => {
    expect(portionsOf(branded)).toEqual([{ label: '1 oz', grams: 28.4 }])
  })

  it('tidies ALL-CAPS names and keeps the brand', () => {
    const n = normalise(branded)
    expect(n?.name).toBe('Cheese')
    expect(n?.brand).toBe('Ferndale Farmstead LLC')
    expect(tidyName('Chicken, breast')).toBe('Chicken, breast')
  })
})
