import type { ActivityLevel, Food, Goal, Macros, MealEntry, Profile, Recipe } from '../data/types'

/**
 * Nutrition maths from roadmap section 6.
 * Keep full precision here; round only when displaying (see `fmt`).
 * Phase B adds unit tests for every function in this file.
 */

export const ZERO: Macros = { kcal: 0, protein: 0, carbs: 0, fat: 0 }

/** 6.1 Portion: value per 100 g × grams / 100 */
export function scale(per100g: Macros, grams: number): Macros {
  if (!(grams > 0)) return ZERO
  const f = grams / 100
  return { kcal: per100g.kcal * f, protein: per100g.protein * f, carbs: per100g.carbs * f, fat: per100g.fat * f }
}

export function add(a: Macros, b: Macros): Macros {
  return { kcal: a.kcal + b.kcal, protein: a.protein + b.protein, carbs: a.carbs + b.carbs, fat: a.fat + b.fat }
}

export function sum(list: Macros[]): Macros {
  return list.reduce(add, ZERO)
}

/** 6.2 Recipe total: sum of every ingredient's portion */
export function recipeTotal(recipe: Recipe, foods: Map<string, Food>): Macros {
  return sum(
    recipe.ingredients.map((i) => {
      const food = foods.get(i.foodId)
      return food ? scale(food.per100g, i.grams) : ZERO
    }),
  )
}

/** 6.2 Per serving: recipe total / servings */
export function perServing(recipe: Recipe, foods: Map<string, Food>): Macros {
  const total = recipeTotal(recipe, foods)
  const n = recipe.servings > 0 ? recipe.servings : 1
  return { kcal: total.kcal / n, protein: total.protein / n, carbs: total.carbs / n, fat: total.fat / n }
}

export function entryMacros(entry: MealEntry, foods: Map<string, Food>, recipes: Map<string, Recipe>): Macros {
  if (entry.kind === 'food') {
    const food = foods.get(entry.foodId)
    return food ? scale(food.per100g, entry.grams) : ZERO
  }
  const recipe = recipes.get(entry.recipeId)
  if (!recipe) return ZERO
  const one = perServing(recipe, foods)
  return { kcal: one.kcal * entry.servings, protein: one.protein * entry.servings, carbs: one.carbs * entry.servings, fat: one.fat * entry.servings }
}

/** 6.4 Daily total: sum of every entry in the day */
export function dayTotal(entries: MealEntry[], foods: Map<string, Food>, recipes: Map<string, Recipe>): Macros {
  return sum(entries.map((e) => entryMacros(e, foods, recipes)))
}

export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  very: 1.725,
  extra: 1.9,
}

export const GOAL_ADJUST: Record<Goal, number> = { cut: -500, maintain: 0, bulk: 300 }

/** 6.3 Mifflin-St Jeor BMR */
export function bmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161)
}

export function tdee(p: Profile): number {
  return bmr(p) * ACTIVITY_FACTORS[p.activity]
}

/** 6.3 Daily target: calories rounded to 50, protein by body weight, fat as % of calories, rest carbs */
export function dailyTarget(p: Profile, proteinPerKg = 2.0, fatShare = 0.25): Macros {
  const kcal = Math.round((tdee(p) + GOAL_ADJUST[p.goal]) / 50) * 50
  const protein = proteinPerKg * p.weightKg
  const fat = (kcal * fatShare) / 9
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4)
  return { kcal, protein, carbs, fat }
}

/**
 * Safety checks from roadmap 9.3. Returns a message to show, or null.
 * The app is a calculator, not medical advice: it refuses to set targets for minors
 * and warns when a target would go below the body's resting energy use (BMR).
 */
export function targetWarning(p: Profile): string | null {
  if (p.age < 18) return 'This app gives targets to adults (18+) only. Please talk to a doctor or dietitian.'
  const t = dailyTarget(p)
  if (t.kcal < bmr(p)) return `This target (${fmtKcal(t.kcal)} kcal) is below your resting energy use (${fmtKcal(bmr(p))} kcal). Consider a smaller deficit, and talk to a professional before eating this little.`
  return null
}

/** Display helpers: kcal as whole numbers, grams with at most one decimal */
export function fmtKcal(n: number): string {
  return Math.round(n).toLocaleString('en-US')
}

export function fmtG(n: number): string {
  const r = Math.round(n * 10) / 10
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}
