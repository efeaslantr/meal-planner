import type { DateKey, Food, MealEntry, Profile, Recipe } from './types'

/**
 * Sample data for the clickable prototype (phase A).
 * Values are approximate and only for illustration; real values will come from USDA in phase D.
 */
export const MOCK_FOODS: Food[] = [
  { id: 'chicken-breast', name: 'Chicken breast, roasted', source: 'usda', per100g: { kcal: 165, protein: 31, carbs: 0, fat: 3.6 }, portions: [{ label: '1 breast', grams: 172 }] },
  { id: 'rice-cooked', name: 'White rice, cooked', source: 'usda', per100g: { kcal: 130, protein: 2.7, carbs: 28, fat: 0.3 }, portions: [{ label: '1 cup', grams: 158 }] },
  { id: 'oats', name: 'Oats, rolled, dry', source: 'usda', per100g: { kcal: 379, protein: 13, carbs: 68, fat: 6.5 }, portions: [{ label: '1/2 cup', grams: 40 }] },
  { id: 'banana', name: 'Banana, raw', source: 'usda', per100g: { kcal: 89, protein: 1.1, carbs: 23, fat: 0.3 }, portions: [{ label: '1 medium', grams: 118 }] },
  { id: 'egg', name: 'Egg, whole, boiled', source: 'usda', per100g: { kcal: 155, protein: 13, carbs: 1.1, fat: 11 }, portions: [{ label: '1 large', grams: 50 }] },
  { id: 'greek-yogurt', name: 'Greek yogurt, plain, nonfat', source: 'usda', per100g: { kcal: 59, protein: 10, carbs: 3.6, fat: 0.4 }, portions: [{ label: '1 cup', grams: 245 }] },
  { id: 'almonds', name: 'Almonds', source: 'usda', per100g: { kcal: 579, protein: 21, carbs: 22, fat: 50 }, portions: [{ label: '1 oz', grams: 28 }] },
  { id: 'red-lentils', name: 'Lentils, red, raw', source: 'usda', per100g: { kcal: 358, protein: 24, carbs: 63, fat: 2.2 }, portions: [{ label: '1 cup', grams: 192 }] },
  { id: 'onion', name: 'Onion, raw', source: 'usda', per100g: { kcal: 40, protein: 1.1, carbs: 9.3, fat: 0.1 }, portions: [{ label: '1 medium', grams: 110 }] },
  { id: 'olive-oil', name: 'Olive oil', source: 'usda', per100g: { kcal: 884, protein: 0, carbs: 0, fat: 100 }, portions: [{ label: '1 tbsp', grams: 13.5 }] },
  { id: 'broccoli', name: 'Broccoli, cooked', source: 'usda', per100g: { kcal: 35, protein: 2.4, carbs: 7.2, fat: 0.4 }, portions: [{ label: '1 cup', grams: 156 }] },
  { id: 'salmon', name: 'Salmon, Atlantic, cooked', source: 'usda', per100g: { kcal: 206, protein: 22, carbs: 0, fat: 12 }, portions: [{ label: '1 fillet', grams: 154 }] },
  { id: 'simit', name: 'Simit (homemade)', source: 'custom', per100g: { kcal: 300, protein: 9, carbs: 55, fat: 5 }, portions: [{ label: '1 piece', grams: 120 }] },
]

export const MOCK_RECIPES: Recipe[] = [
  {
    id: 'lentil-soup',
    name: 'Red lentil soup',
    servings: 4,
    ingredients: [
      { foodId: 'red-lentils', grams: 200 },
      { foodId: 'onion', grams: 100 },
      { foodId: 'olive-oil', grams: 30 },
    ],
  },
  {
    id: 'overnight-oats',
    name: 'Protein overnight oats',
    servings: 1,
    ingredients: [
      { foodId: 'oats', grams: 50 },
      { foodId: 'greek-yogurt', grams: 150 },
      { foodId: 'banana', grams: 60 },
    ],
  },
]

export const MOCK_PROFILE: Profile = {
  name: 'Efe',
  sex: 'male',
  birthDate: '2001-06-15',
  age: 25,
  heightCm: 180,
  weightKg: 80,
  activity: 'moderate',
  goal: 'cut',
}

export function mockPlan(today: DateKey, addDays: (d: DateKey, n: number) => DateKey): Record<DateKey, MealEntry[]> {
  const plan: Record<DateKey, MealEntry[]> = {
    [today]: [
      { id: 'e1', meal: 'breakfast', kind: 'recipe', recipeId: 'overnight-oats', servings: 1 },
      { id: 'e2', meal: 'lunch', kind: 'food', foodId: 'chicken-breast', grams: 150 },
      { id: 'e3', meal: 'lunch', kind: 'food', foodId: 'rice-cooked', grams: 200 },
      { id: 'e4', meal: 'snack', kind: 'food', foodId: 'almonds', grams: 28 },
    ],
  }
  // A few earlier days so the week view has something to show.
  const samples: MealEntry[][] = [
    [
      { id: 'p1', meal: 'breakfast', kind: 'food', foodId: 'egg', grams: 150 },
      { id: 'p2', meal: 'lunch', kind: 'recipe', recipeId: 'lentil-soup', servings: 2 },
      { id: 'p3', meal: 'dinner', kind: 'food', foodId: 'salmon', grams: 180 },
      { id: 'p4', meal: 'dinner', kind: 'food', foodId: 'rice-cooked', grams: 250 },
    ],
    [
      { id: 'q1', meal: 'breakfast', kind: 'recipe', recipeId: 'overnight-oats', servings: 1 },
      { id: 'q2', meal: 'lunch', kind: 'food', foodId: 'chicken-breast', grams: 200 },
      { id: 'q3', meal: 'lunch', kind: 'food', foodId: 'broccoli', grams: 150 },
      { id: 'q4', meal: 'dinner', kind: 'food', foodId: 'simit', grams: 120 },
      { id: 'q5', meal: 'snack', kind: 'food', foodId: 'banana', grams: 118 },
    ],
  ]
  plan[addDays(today, -1)] = samples[0]
  plan[addDays(today, -2)] = samples[1]
  return plan
}
