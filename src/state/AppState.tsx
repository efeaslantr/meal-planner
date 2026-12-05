import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { MOCK_FOODS, MOCK_PROFILE, MOCK_RECIPES, mockPlan } from '../data/mock'
import type { DateKey, Food, MealEntry, Profile, Recipe } from '../data/types'
import { addDays, todayKey } from '../lib/date'
import { newId } from '../lib/id'
import { dailyTarget } from '../lib/nutrition'
import { saveUsda, searchUsda } from '../lib/foodsApi'
import { insertCustomFood, loadCustomFoods } from '../lib/foodsRepo'
import { loadProfile, saveProfileAndTarget } from '../lib/profileRepo'
import { supabase } from '../lib/supabase'
import { Ctx, type AppState, type AuthResult } from './useApp'

const EMPTY_PROFILE: Profile = { name: '', sex: 'male', birthDate: '', age: 0, heightCm: 0, weightKg: 0, activity: 'moderate', goal: 'maintain' }

/**
 * App state. Accounts and profiles live in Supabase (phase C).
 * Foods, recipes and the meal plan are still in memory; they move to the database in phases D–F.
 * Without Supabase env vars the whole app runs in demo mode on sample data.
 */
export function AppStateProvider({ children }: { children: ReactNode }) {
  const demo = supabase === null
  const [session, setSession] = useState<Session | null>(null)
  const [demoSignedIn, setDemoSignedIn] = useState(false)
  const [sessionChecked, setSessionChecked] = useState(demo)
  // The loaded profile, tagged with the user it belongs to so a stale one is never shown.
  const [loaded, setLoaded] = useState<{ userId: string | null; profile: Profile | null }>({ userId: null, profile: null })
  // Foods the app has loaded so far: sample foods in demo mode, otherwise your custom foods + USDA foods you picked.
  const [foods, setFoods] = useState<Food[]>(demo ? MOCK_FOODS : [])
  const [recipes, setRecipes] = useState<Recipe[]>(demo ? MOCK_RECIPES : [])
  const [plan, setPlan] = useState<Record<DateKey, MealEntry[]>>(() => (demo ? mockPlan(todayKey(), addDays) : {}))
  const [selectedDate, setSelectedDate] = useState<DateKey>(todayKey())

  // Follow the Supabase session (sign in, sign out, token refresh, other tabs).
  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionChecked(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  // Load the profile whenever the signed-in user changes.
  const userId = demo ? 'demo' : (session?.user.id ?? null)
  useEffect(() => {
    if (!supabase || !userId) return
    let cancelled = false
    loadCustomFoods(supabase, userId)
      .then((custom) => !cancelled && setFoods((prev) => [...custom, ...prev.filter((f) => !custom.some((c) => c.id === f.id))]))
      .catch((e) => console.error('Could not load custom foods', e))
    loadProfile(supabase, userId)
      .then((p) => !cancelled && setLoaded({ userId, profile: p }))
      .catch((e) => {
        console.error('Could not load profile', e)
        if (!cancelled) setLoaded({ userId, profile: null })
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const savedProfile = loaded.userId === userId ? loaded.profile : null
  const loading = !sessionChecked || (!demo && userId !== null && loaded.userId !== userId)

  const value = useMemo<AppState>(() => {
    const foodMap = new Map(foods.map((f) => [f.id, f]))
    const recipeMap = new Map(recipes.map((r) => [r.id, r]))
    const profile = savedProfile ?? (demo ? MOCK_PROFILE : EMPTY_PROFILE)
    return {
      loading,
      demo,
      signedIn: demo ? demoSignedIn : session !== null,
      email: session?.user.email ?? null,
      onboarded: savedProfile !== null,
      profile,
      foods,
      recipes,
      plan,
      selectedDate,
      foodMap,
      recipeMap,
      target: dailyTarget(profile),

      authenticate: async (mode, email, password): Promise<AuthResult> => {
        if (!supabase) {
          setDemoSignedIn(true)
          return { ok: true }
        }
        if (mode === 'signup') {
          const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } })
          if (error) return { ok: false, message: error.message }
          return { ok: true, needsEmailConfirm: data.session === null }
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return error ? { ok: false, message: error.message } : { ok: true }
      },

      signOut: async () => {
        if (supabase) await supabase.auth.signOut()
        setDemoSignedIn(false)
        setLoaded({ userId: null, profile: null })
        if (!demo) {
          setFoods([])
          setRecipes([])
          setPlan({})
        }
      },

      saveProfile: async (p, consent) => {
        if (!supabase || !userId || demo) {
          setLoaded({ userId, profile: p })
          return { ok: true }
        }
        try {
          await saveProfileAndTarget(supabase, userId, p, dailyTarget(p), consent)
          setLoaded({ userId, profile: p })
          return { ok: true }
        } catch (e) {
          return { ok: false, message: e instanceof Error ? e.message : 'Could not save. Please try again.' }
        }
      },

      setSelectedDate,
      addEntry: (date, entry) =>
        setPlan((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), { ...entry, id: newId('e') } as MealEntry] })),
      removeEntry: (date, id) => setPlan((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((e) => e.id !== id) })),
      searchFoods: async (q, signal) => {
        const term = q.trim().toLowerCase()
        const local = foods.filter((f) => f.name.toLowerCase().includes(term))
        if (demo || term.length < 2) return term ? local : foods
        const custom = local.filter((f) => f.source === 'custom')
        const remote = await searchUsda(term, signal)
        // already-saved USDA foods replace their search twins so they keep their database id
        const saved = new Map(foods.filter((f) => f.sourceId).map((f) => [f.sourceId, f]))
        return [...custom, ...remote.map((r) => (r.sourceId && saved.get(r.sourceId)) || r)]
      },

      resolveFood: async (food) => {
        if (!food.id.startsWith('usda:')) return food
        const saved = await saveUsda(food.sourceId ?? food.id.slice(5))
        setFoods((prev) => [saved, ...prev.filter((f) => f.id !== saved.id)])
        return saved
      },

      addCustomFood: async (food) => {
        const created: Food =
          supabase && userId && !demo ? await insertCustomFood(supabase, userId, food) : { ...food, id: newId('food'), source: 'custom' }
        setFoods((prev) => [created, ...prev])
        return created
      },
      saveRecipe: (recipe) =>
        setRecipes((prev) => (prev.some((r) => r.id === recipe.id) ? prev.map((r) => (r.id === recipe.id ? recipe : r)) : [recipe, ...prev])),
    }
  }, [loading, demo, demoSignedIn, session, savedProfile, foods, recipes, plan, selectedDate, userId])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
