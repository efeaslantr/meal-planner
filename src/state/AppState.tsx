import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MOCK_FOODS, MOCK_PROFILE, MOCK_RECIPES, mockPlan } from '../data/mock'
import type { DateKey, Food, MealEntry, Profile, Recipe } from '../data/types'
import { addDays, todayKey, weekOf } from '../lib/date'
import { newId } from '../lib/id'
import { dailyTarget } from '../lib/nutrition'
import { saveUsda, searchUsda } from '../lib/foodsApi'
import { insertCustomFood, loadCustomFoods } from '../lib/foodsRepo'
import { deleteAccountRequest, exportAccount } from '../lib/accountRepo'
import { deleteEntry, insertEntry, loadPlan } from '../lib/planRepo'
import { loadProfile, saveProfileAndTarget } from '../lib/profileRepo'
import { deleteRecipeRow, loadRecipes, saveRecipeRow } from '../lib/recipesRepo'
import { supabase } from '../lib/supabase'
import { Ctx, type AppState, type AuthResult } from './useApp'

const EMPTY_PROFILE: Profile = { name: '', sex: 'male', birthDate: '', age: 0, heightCm: 0, weightKg: 0, activity: 'moderate', goal: 'maintain' }

/**
 * App state. Accounts and profiles live in Supabase (phase C).
 * Custom foods, saved USDA foods (phase D), recipes (phase E) and the meal plan (phase F) live in the database too.
 * Meal entries are added and removed in the screen first, then saved; if saving fails the change is undone
 * and `syncError` explains why. That keeps the daily totals instant.
 * Without Supabase env vars the whole app runs in demo mode on sample data.
 */
/** Database ids are numbers; ids made in the browser (still saving, or demo) are not. */
const isDbId = (id: string) => /^\d+$/.test(id)

/** Adds foods that are not loaded yet (by id), keeping the ones already there. */
function mergeFoods(prev: Food[], more: Food[]): Food[] {
  const known = new Set(prev.map((f) => f.id))
  const added = new Map(more.filter((f) => !known.has(f.id)).map((f) => [f.id, f]))
  return added.size ? [...prev, ...added.values()] : prev
}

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
  const [syncError, setSyncError] = useState<string | null>(null)
  // Weeks (by their Monday) already loaded for the current user, so moving between days doesn't refetch.
  const loadedWeeks = useRef<{ userId: string | null; weeks: Set<DateKey> }>({ userId: null, weeks: new Set() })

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
    loadRecipes(supabase, userId)
      .then(({ recipes: saved, foods: used }) => {
        if (cancelled) return
        setRecipes(saved)
        // the foods inside recipes are needed to compute their macros
        setFoods((prev) => mergeFoods(prev, used))
      })
      .catch((e) => console.error('Could not load recipes', e))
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

  // Load the meal plan for the week being looked at.
  const weekStart = weekOf(selectedDate)[0]
  useEffect(() => {
    if (!supabase || !userId || demo) return
    if (loadedWeeks.current.userId !== userId) loadedWeeks.current = { userId, weeks: new Set() }
    const weeks = loadedWeeks.current.weeks
    if (weeks.has(weekStart)) return
    weeks.add(weekStart)
    loadPlan(supabase, userId, weekStart, addDays(weekStart, 6))
      .then(({ plan: days, foods: used }) => {
        if (loadedWeeks.current.userId !== userId) return
        setFoods((prev) => mergeFoods(prev, used))
        // entries still being saved (browser ids) stay; everything else comes from the database
        setPlan((prev) => {
          const next = { ...prev }
          for (const d of Object.keys(days)) next[d] = [...days[d], ...(prev[d] ?? []).filter((e) => !isDbId(e.id))]
          return next
        })
      })
      .catch((e) => {
        weeks.delete(weekStart)
        console.error('Could not load meal plan', e)
        setSyncError('Could not load your meals. Check your connection and try again.')
      })
  }, [userId, weekStart, demo])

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
      guest: session?.user.is_anonymous ?? false,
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

      signInAsGuest: async (): Promise<AuthResult> => {
        if (!supabase) {
          setDemoSignedIn(true)
          return { ok: true }
        }
        const { error } = await supabase.auth.signInAnonymously()
        if (!error) return { ok: true }
        if (/anonymous/i.test(error.message)) return { ok: false, message: 'Guest access is turned off right now. Please sign up with email.' }
        return { ok: false, message: error.message }
      },

      signOut: async () => {
        if (supabase) await supabase.auth.signOut()
        setDemoSignedIn(false)
        setLoaded({ userId: null, profile: null })
        if (!demo) {
          setFoods([])
          setRecipes([])
          setPlan({})
          setSyncError(null)
          loadedWeeks.current = { userId: null, weeks: new Set() }
        }
      },

      exportData: async () => {
        if (!supabase || !userId || demo) return { exportedAt: new Date().toISOString(), demo: true, profile: savedProfile, foods, recipes, plan }
        return exportAccount(supabase, userId, session?.user.email ?? null)
      },

      deleteAccount: async () => {
        try {
          if (supabase && !demo) {
            const token = session?.access_token
            if (!token) return { ok: false, message: 'Please sign in again.' }
            await deleteAccountRequest(token)
            await supabase.auth.signOut().catch(() => undefined)
          }
          setDemoSignedIn(false)
          setLoaded({ userId: null, profile: null })
          setFoods(demo ? MOCK_FOODS : [])
          setRecipes(demo ? MOCK_RECIPES : [])
          setPlan({})
          setSyncError(null)
          loadedWeeks.current = { userId: null, weeks: new Set() }
          return { ok: true }
        } catch (e) {
          return { ok: false, message: e instanceof Error ? e.message : 'Could not delete the account. Please try again.' }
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
      syncError,
      dismissSyncError: () => setSyncError(null),

      addEntry: (date, entry) => {
        const tempId = newId('e')
        const position = (plan[date] ?? []).length
        setPlan((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), { ...entry, id: tempId } as MealEntry] }))
        if (!supabase || !userId || demo) return
        insertEntry(supabase, userId, date, entry, position)
          .then((id) =>
            setPlan((prev) => {
              const list = prev[date] ?? []
              // removed while it was still saving: remove the saved row too
              if (!list.some((e) => e.id === tempId)) {
                if (supabase) deleteEntry(supabase, id).catch((e) => console.error('Could not delete entry', e))
                return prev
              }
              return { ...prev, [date]: list.map((e) => (e.id === tempId ? { ...e, id } : e)) }
            }),
          )
          .catch((e) => {
            console.error('Could not save entry', e)
            setPlan((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((x) => x.id !== tempId) }))
            setSyncError('Could not save that meal, so it was removed. Please try again.')
          })
      },

      removeEntry: (date, id) => {
        const before = plan[date] ?? []
        setPlan((prev) => ({ ...prev, [date]: (prev[date] ?? []).filter((e) => e.id !== id) }))
        if (!supabase || !userId || demo || !isDbId(id)) return
        deleteEntry(supabase, id).catch((e) => {
          console.error('Could not delete entry', e)
          const removed = before.find((x) => x.id === id)
          if (removed) setPlan((prev) => ({ ...prev, [date]: [...(prev[date] ?? []), removed] }))
          setSyncError('Could not remove that meal. Please try again.')
        })
      },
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
      saveRecipe: async (recipe) => {
        try {
          const saved = supabase && userId && !demo ? await saveRecipeRow(supabase, userId, recipe) : recipe
          setRecipes((prev) => [saved, ...prev.filter((r) => r.id !== recipe.id && r.id !== saved.id)])
          return { ok: true }
        } catch (e) {
          return { ok: false, message: e instanceof Error ? e.message : 'Could not save the recipe. Please try again.' }
        }
      },

      deleteRecipe: async (id) => {
        try {
          if (supabase && userId && !demo) await deleteRecipeRow(supabase, id)
          setRecipes((prev) => prev.filter((r) => r.id !== id))
          // same as the database: logged servings of this recipe go with it
          setPlan((prev) => Object.fromEntries(Object.entries(prev).map(([d, list]) => [d, list.filter((e) => !(e.kind === 'recipe' && e.recipeId === id))])))
          return { ok: true }
        } catch (e) {
          return { ok: false, message: e instanceof Error ? e.message : 'Could not delete the recipe. Please try again.' }
        }
      },
    }
  }, [loading, demo, demoSignedIn, session, savedProfile, foods, recipes, plan, selectedDate, userId, syncError])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
