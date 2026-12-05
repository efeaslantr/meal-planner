/** Nutrition values are always stored per 100 g (see roadmap section 5). */
export type Macros = {
  kcal: number
  protein: number
  carbs: number
  fat: number
}

export type Portion = { label: string; grams: number }

export type Food = {
  /** database id; "usda:<fdcId>" for a search result that is not saved yet */
  id: string
  /** USDA fdcId or Open Food Facts barcode */
  sourceId?: string
  name: string
  brand?: string
  source: 'usda' | 'off' | 'custom'
  per100g: Macros
  portions: Portion[]
}

export type RecipeIngredient = { foodId: string; grams: number }

export type Recipe = {
  id: string
  name: string
  servings: number
  ingredients: RecipeIngredient[]
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export type MealEntry =
  | { id: string; meal: MealType; kind: 'food'; foodId: string; grams: number }
  | { id: string; meal: MealType; kind: 'recipe'; recipeId: string; servings: number }

/** A meal entry before it has an id (Omit on each member, so food and recipe fields stay apart). */
export type NewMealEntry = MealEntry extends infer E ? (E extends MealEntry ? Omit<E, 'id'> : never) : never

/** ISO date string, e.g. "2026-12-05". */
export type DateKey = string

export type Goal = 'cut' | 'maintain' | 'bulk'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very' | 'extra'

export type Profile = {
  name: string
  sex: 'male' | 'female'
  /** "YYYY-MM-DD"; stored in the database */
  birthDate: string
  /** whole years, derived from birthDate (see ageFrom) */
  age: number
  heightCm: number
  weightKg: number
  activity: ActivityLevel
  goal: Goal
}

export const MEAL_LABELS: Record<MealType, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snacks',
}

export const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
