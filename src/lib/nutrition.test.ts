import { describe, expect, it } from 'vitest'
import { MOCK_FOODS, MOCK_RECIPES } from '../data/mock'
import type { Food, Profile, Recipe } from '../data/types'
import { bmr, dailyTarget, dayTotal, entryMacros, fmtG, fmtKcal, perServing, recipeTotal, scale, targetWarning, tdee, ZERO } from './nutrition'

/** Every number here is a worked example from the roadmap, section 6. */

const foods = new Map(MOCK_FOODS.map((f) => [f.id, f]))
const recipes = new Map(MOCK_RECIPES.map((r) => [r.id, r]))
const chicken = foods.get('chicken-breast') as Food
const lentilSoup = recipes.get('lentil-soup') as Recipe

const roadmapAthlete: Profile = { name: 'Test', sex: 'male', birthDate: '2001-06-15', age: 25, heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'cut' }

describe('6.1 portion', () => {
  it('150 g chicken breast = 247.5 kcal, 46.5 g protein, 0 g carbs, 5.4 g fat', () => {
    const m = scale(chicken.per100g, 150)
    expect(m.kcal).toBeCloseTo(247.5)
    expect(m.protein).toBeCloseTo(46.5)
    expect(m.carbs).toBeCloseTo(0)
    expect(m.fat).toBeCloseTo(5.4)
  })

  it('0 g is zero', () => {
    expect(scale(chicken.per100g, 0)).toEqual(ZERO)
  })

  it('a negative amount counts as zero', () => {
    expect(scale(chicken.per100g, -50)).toEqual(ZERO)
  })
})

describe('6.2 recipe', () => {
  it('red lentil soup total = 1,021.2 kcal, 49.1 P, 135.3 C, 34.5 F', () => {
    const t = recipeTotal(lentilSoup, foods)
    expect(t.kcal).toBeCloseTo(1021.2)
    expect(t.protein).toBeCloseTo(49.1)
    expect(t.carbs).toBeCloseTo(135.3)
    expect(t.fat).toBeCloseTo(34.5)
  })

  it('per serving (÷ 4) = 255.3 kcal, 12.3 P, 33.8 C, 8.6 F', () => {
    const s = perServing(lentilSoup, foods)
    expect(s.kcal).toBeCloseTo(255.3, 1)
    expect(s.protein).toBeCloseTo(12.275, 3)
    expect(s.carbs).toBeCloseTo(33.825, 3)
    expect(s.fat).toBeCloseTo(8.625, 3)
  })

  it('an empty recipe is zero', () => {
    expect(recipeTotal({ ...lentilSoup, ingredients: [] }, foods)).toEqual(ZERO)
  })

  it('0 servings is treated as 1 instead of dividing by zero', () => {
    expect(perServing({ ...lentilSoup, servings: 0 }, foods)).toEqual(recipeTotal(lentilSoup, foods))
  })

  it('an ingredient whose food is missing adds nothing', () => {
    const broken: Recipe = { ...lentilSoup, ingredients: [...lentilSoup.ingredients, { foodId: 'does-not-exist', grams: 500 }] }
    expect(recipeTotal(broken, foods)).toEqual(recipeTotal(lentilSoup, foods))
  })
})

describe('6.3 daily target', () => {
  it('BMR for the roadmap athlete is 1,805 kcal', () => {
    expect(bmr(roadmapAthlete)).toBe(1805)
  })

  it('BMR for a woman uses −161', () => {
    expect(bmr({ sex: 'female', age: 30, heightCm: 165, weightKg: 60 })).toBeCloseTo(1320.25)
  })

  it('TDEE = BMR × 1.55 for moderate activity = 2,797.75 kcal', () => {
    expect(tdee(roadmapAthlete)).toBeCloseTo(2797.75)
  })

  it('cut target = 2,300 kcal, 160 g protein, 64 g fat, 271 g carbs', () => {
    const t = dailyTarget(roadmapAthlete)
    expect(t.kcal).toBe(2300)
    expect(t.protein).toBe(160)
    expect(t.fat).toBeCloseTo(63.89, 2)
    expect(t.carbs).toBeCloseTo(271.25, 2)
  })

  it('maintain and bulk move the target by 0 and +300 kcal', () => {
    expect(dailyTarget({ ...roadmapAthlete, goal: 'maintain' }).kcal).toBe(2800)
    expect(dailyTarget({ ...roadmapAthlete, goal: 'bulk' }).kcal).toBe(3100)
  })

  it('macro calories add up to the calorie target (4/4/9)', () => {
    const t = dailyTarget(roadmapAthlete)
    expect(t.protein * 4 + t.carbs * 4 + t.fat * 9).toBeCloseTo(t.kcal)
  })

  it('carbs never go negative when protein is very high', () => {
    const t = dailyTarget({ ...roadmapAthlete, sex: 'female', heightCm: 150, weightKg: 120, activity: 'sedentary' }, 4)
    expect(t.carbs).toBeGreaterThanOrEqual(0)
  })
})

describe('target warnings (roadmap 9.3)', () => {
  it('no warning for the roadmap athlete', () => {
    expect(targetWarning(roadmapAthlete)).toBeNull()
  })

  it('warns when the target is below BMR', () => {
    const small: Profile = { ...roadmapAthlete, sex: 'female', heightCm: 155, weightKg: 50, activity: 'sedentary' }
    expect(targetWarning(small)).toMatch(/below/i)
  })

  it('does not give a target to people under 18', () => {
    expect(targetWarning({ ...roadmapAthlete, age: 16 })).toMatch(/18/)
  })
})

describe('6.4 day total', () => {
  it('sums foods and recipe servings', () => {
    const entries = [
      { id: 'a', meal: 'lunch' as const, kind: 'food' as const, foodId: 'chicken-breast', grams: 150 },
      { id: 'b', meal: 'dinner' as const, kind: 'recipe' as const, recipeId: 'lentil-soup', servings: 2 },
    ]
    const total = dayTotal(entries, foods, recipes)
    expect(total.kcal).toBeCloseTo(247.5 + 1021.2 / 2)
    expect(total.protein).toBeCloseTo(46.5 + 49.1 / 2)
  })

  it('a recipe entry with 2 servings is twice one serving', () => {
    const m = entryMacros({ id: 'x', meal: 'lunch', kind: 'recipe', recipeId: 'lentil-soup', servings: 2 }, foods, recipes)
    expect(m.kcal).toBeCloseTo(perServing(lentilSoup, foods).kcal * 2)
  })

  it('an empty day is zero', () => {
    expect(dayTotal([], foods, recipes)).toEqual(ZERO)
  })
})

describe('display rounding', () => {
  it('kcal as whole numbers with thousands separators', () => {
    expect(fmtKcal(1021.2)).toBe('1,021')
    expect(fmtKcal(247.5)).toBe('248')
  })

  it('grams with at most one decimal', () => {
    expect(fmtG(12.275)).toBe('12.3')
    expect(fmtG(160)).toBe('160')
    expect(fmtG(5.4)).toBe('5.4')
  })
})
