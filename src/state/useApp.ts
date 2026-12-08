import { createContext, useContext } from 'react'
import type { DateKey, Food, Macros, MealEntry, NewMealEntry, Profile, Recipe } from '../data/types'

export type AuthMode = 'signin' | 'signup'
export type AuthResult = { ok: true; needsEmailConfirm?: boolean } | { ok: false; message: string }

export type Result = { ok: true } | { ok: false; message: string }

export type AppState = {
  /** true while the session and profile are being loaded */
  loading: boolean
  /** no database configured: sample data only */
  demo: boolean
  signedIn: boolean
  email: string | null
  /** signed in without email (Supabase anonymous sign-in): data is saved, but only on this browser */
  guest: boolean
  onboarded: boolean
  profile: Profile
  foods: Food[]
  recipes: Recipe[]
  plan: Record<DateKey, MealEntry[]>
  selectedDate: DateKey
  foodMap: Map<string, Food>
  recipeMap: Map<string, Recipe>
  target: Macros
  authenticate: (mode: AuthMode, email: string, password: string) => Promise<AuthResult>
  /** starts a guest account: no email or password needed */
  signInAsGuest: () => Promise<AuthResult>
  signOut: () => Promise<void>
  /** saves profile + today's target; consent = true only from onboarding */
  saveProfile: (p: Profile, consent: boolean) => Promise<{ ok: true } | { ok: false; message: string }>
  /** everything stored about you, as one object (downloaded as JSON) */
  exportData: () => Promise<unknown>
  /** deletes the account and all its data, then signs out */
  deleteAccount: () => Promise<Result>
  setSelectedDate: (d: DateKey) => void
  /** last failed save/load of the meal plan, shown as a banner */
  syncError: string | null
  dismissSyncError: () => void
  /** shows the entry at once, then saves it; undone with syncError if saving fails */
  addEntry: (date: DateKey, entry: NewMealEntry) => void
  removeEntry: (date: DateKey, id: string) => void
  /** demo: filters sample foods; otherwise your custom foods + USDA search */
  searchFoods: (q: string, signal?: AbortSignal) => Promise<Food[]>
  /** turns a picked search result into a saved food (USDA results are cached in the database first) */
  resolveFood: (food: Food) => Promise<Food>
  addCustomFood: (food: Omit<Food, 'id' | 'source'>) => Promise<Food>
  /** creates or updates a recipe (in the database when signed in) */
  saveRecipe: (recipe: Recipe) => Promise<Result>
  deleteRecipe: (id: string) => Promise<Result>
}

export const Ctx = createContext<AppState | null>(null)

/** Screens read and change app data through this hook. */
export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp must be used inside AppStateProvider')
  return v
}
