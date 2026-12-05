import { useMemo, useState, type ReactNode } from 'react'
import { MOCK_FOODS, MOCK_PROFILE, MOCK_RECIPES, mockPlan } from '../data/mock'
import type { DateKey, Food, MealEntry, Profile, Recipe } from '../data/types'
import { dailyTarget } from '../lib/nutrition'
import { addDays, todayKey } from '../lib/date'
import { newId } from '../lib/id'
import { Ctx, type AppState } from './useApp'

/** In-memory app state for the phase A prototype. Phase C replaces this with Supabase. */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const [signedIn, setSignedIn] = useState(false)
  const [onboarded, setOnboarded] = useState(false)
  const [profile, setProfile] = useState<Profile>(MOCK_PROFILE)
  const [foods, setFoods] = useState<Food[]>(MOCK_FOODS)
  const [recipes, setRecipes] = useState<Recipe[]>(MOCK_RECIPES)
  const [plan, setPlan] = useState<Record<DateKey, MealEntry[]>>(() => mockPlan(todayKey(), addDays))
  const [selectedDate, setSelectedDate] = useState<DateKey>(todayKey())

  const value = useMemo<AppState>(() => {
    const foodMap = new Map(foods.map((f) => [f.id, f]))
    const recipeMap = new Map(recipes.map((r) => [r.id, r]))
    return {
      signedIn,
      onboarded,
      profile,
      foods,
      recipes,
      plan,
      selectedDate,
      foodMap,
      recipeMap,
      target: dailyTarget(profile),
      signIn: () => setSignedIn(true),
      signOut: () => {
        setSignedIn(false)
        setOnboarded(false)
      },
      completeOnboarding: (p) => {
        setProfile(p)
        setOnboarded(true)
      },
      updateProfile: setProfile,
      setSelectedDate,
      addEntry: (date, entry) =>
        setPlan((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), { ...entry, id: newId('e') } as MealEntry] })),
      removeEntry: (date, id) => setPlan((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((e) => e.id !== id) })),
      addCustomFood: (food) => {
        const created: Food = { ...food, id: newId('food'), source: 'custom' }
        setFoods((prev) => [created, ...prev])
        return created
      },
      saveRecipe: (recipe) =>
        setRecipes((prev) => (prev.some((r) => r.id === recipe.id) ? prev.map((r) => (r.id === recipe.id ? recipe : r)) : [recipe, ...prev])),
    }
  }, [signedIn, onboarded, profile, foods, recipes, plan, selectedDate])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
