import { createContext, useContext } from 'react'
import type { DateKey, Food, MealEntry, Profile, Recipe } from '../data/types'
import type { dailyTarget } from '../lib/nutrition'

/**
 * In-memory app state for the phase A prototype.
 * Phase C replaces this with Supabase; the screens keep using the same hook.
 */
export type AppState = {
  signedIn: boolean
  onboarded: boolean
  profile: Profile
  foods: Food[]
  recipes: Recipe[]
  plan: Record<DateKey, MealEntry[]>
  selectedDate: DateKey
  foodMap: Map<string, Food>
  recipeMap: Map<string, Recipe>
  target: ReturnType<typeof dailyTarget>
  signIn: () => void
  signOut: () => void
  completeOnboarding: (p: Profile) => void
  updateProfile: (p: Profile) => void
  setSelectedDate: (d: DateKey) => void
  addEntry: (date: DateKey, entry: Omit<MealEntry, 'id'>) => void
  removeEntry: (date: DateKey, id: string) => void
  addCustomFood: (food: Omit<Food, 'id' | 'source'>) => Food
  saveRecipe: (recipe: Recipe) => void
}

export const Ctx = createContext<AppState | null>(null)

/** Screens read and change app data through this hook. */
export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStateProvider')
  return v
}
