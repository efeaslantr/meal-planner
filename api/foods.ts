/**
 * Vercel Function: food search and caching (roadmap phase D).
 *
 *   GET  /api/foods?q=chicken   -> search USDA FoodData Central, return normalised foods
 *   POST /api/foods {fdcId}     -> save one USDA food (with portions) into the shared `foods` table, return it
 *
 * The USDA key and the Supabase service key live only here, on the server (Vercel env vars),
 * never in the browser. Both routes need a signed-in user (Supabase access token).
 *
 * This file is self-contained on purpose: Vercel compiles each file in /api on its own.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// ---------- Types (same shape as src/data/types.ts) ----------

export type Macros = { kcal: number; protein: number; carbs: number; fat: number }
export type Portion = { label: string; grams: number }
export type ApiFood = {
  id: string
  source: 'usda'
  sourceId: string
  name: string
  brand?: string
  per100g: Macros
  portions: Portion[]
}

type SearchNutrient = { nutrientId?: number; nutrientNumber?: string; unitName?: string; value?: number }
type DetailNutrient = { amount?: number; nutrient?: { id?: number; number?: string; unitName?: string } }
type UsdaPortion = {
  gramWeight?: number
  amount?: number
  modifier?: string
  portionDescription?: string
  measureUnit?: { name?: string; abbreviation?: string }
}
export type UsdaFood = {
  fdcId: number
  description: string
  dataType?: string
  brandOwner?: string
  brandName?: string
  servingSize?: number
  servingSizeUnit?: string
  householdServingFullText?: string
  foodNutrients?: (SearchNutrient & DetailNutrient)[]
  foodPortions?: UsdaPortion[]
}

// ---------- Normalising USDA data (pure functions, unit-tested) ----------

// USDA nutrient ids. Values in FoodData Central are per 100 g.
const ENERGY_KCAL = 1008
const ENERGY_ATWATER_SPECIFIC = 2048
const ENERGY_ATWATER_GENERAL = 2047
const PROTEIN = 1003
const FAT = 1004
const CARBS = 1005

function nutrientValue(food: UsdaFood, id: number): number | undefined {
  for (const n of food.foodNutrients ?? []) {
    const nid = n.nutrientId ?? n.nutrient?.id
    const unit = (n.unitName ?? n.nutrient?.unitName ?? '').toLowerCase()
    if (nid !== id) continue
    if (id === ENERGY_KCAL || id === ENERGY_ATWATER_GENERAL || id === ENERGY_ATWATER_SPECIFIC) {
      if (unit && unit !== 'kcal') continue // skip kJ rows
    }
    const v = n.value ?? n.amount
    if (typeof v === 'number' && Number.isFinite(v)) return v
  }
  return undefined
}

const round2 = (n: number) => Math.round(n * 100) / 100

export function macrosPer100g(food: UsdaFood): Macros | null {
  const protein = nutrientValue(food, PROTEIN) ?? 0
  const fat = nutrientValue(food, FAT) ?? 0
  const carbs = nutrientValue(food, CARBS) ?? 0
  const kcal =
    nutrientValue(food, ENERGY_KCAL) ??
    nutrientValue(food, ENERGY_ATWATER_SPECIFIC) ??
    nutrientValue(food, ENERGY_ATWATER_GENERAL) ??
    (protein || fat || carbs ? protein * 4 + carbs * 4 + fat * 9 : undefined)
  if (kcal === undefined) return null
  return { kcal: round2(kcal), protein: round2(protein), carbs: round2(carbs), fat: round2(fat) }
}

/** "CHEESE, CHEDDAR" -> "Cheese, cheddar"; normal descriptions stay as they are. */
export function tidyName(s: string): string {
  const t = s.trim().replace(/\s+/g, ' ')
  if (t !== t.toUpperCase()) return t
  const lower = t.toLowerCase()
  return lower.charAt(0).toUpperCase() + lower.slice(1)
}

export function portionsOf(food: UsdaFood): Portion[] {
  const out: Portion[] = []
  for (const p of food.foodPortions ?? []) {
    if (!p.gramWeight || p.gramWeight <= 0) continue
    let label = p.portionDescription?.trim() ?? ''
    if (!label || /quantity not specified/i.test(label)) {
      const unit = p.measureUnit?.name && p.measureUnit.name !== 'undetermined' ? p.measureUnit.name : ''
      label = [p.amount ?? 1, unit, p.modifier ?? ''].filter((x) => x !== '').join(' ').trim()
    }
    if (!label) continue
    out.push({ label, grams: round2(p.gramWeight) })
  }
  const unit = food.servingSizeUnit?.toLowerCase()
  if (food.servingSize && food.servingSize > 0 && (unit === 'g' || unit === 'grm')) {
    out.push({ label: food.householdServingFullText?.trim() || '1 serving', grams: round2(food.servingSize) })
  }
  // drop duplicates by label, keep the first
  return out.filter((p, i) => out.findIndex((q) => q.label === p.label) === i).slice(0, 8)
}

export function normalise(food: UsdaFood): Omit<ApiFood, 'id'> | null {
  const per100g = macrosPer100g(food)
  if (!per100g) return null
  const brand = food.brandName || food.brandOwner
  return {
    source: 'usda',
    sourceId: String(food.fdcId),
    name: tidyName(food.description),
    ...(brand ? { brand: tidyName(brand) } : {}),
    per100g,
    portions: portionsOf(food),
  }
}

// ---------- HTTP handler ----------

const USDA = 'https://api.nal.usda.gov/fdc/v1'

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}

function env(name: string): string {
  const v = process.env[name]
  if (!v) throw new Error(`Missing environment variable ${name}`)
  return v
}

async function requireUser(request: Request): Promise<boolean> {
  const token = request.headers.get('authorization')?.replace(/^Bearer\s+/i, '')
  if (!token) return false
  const anon = createClient(env('VITE_SUPABASE_URL'), env('VITE_SUPABASE_ANON_KEY'))
  const { data, error } = await anon.auth.getUser(token)
  return !error && !!data.user
}

async function usdaSearch(q: string, dataType: string, pageSize: number): Promise<UsdaFood[]> {
  const url = new URL(`${USDA}/foods/search`)
  url.searchParams.set('query', q)
  url.searchParams.set('dataType', dataType)
  url.searchParams.set('pageSize', String(pageSize))
  url.searchParams.set('api_key', env('USDA_API_KEY'))
  const res = await fetch(url)
  if (res.status === 429) throw new Error('USDA rate limit reached, try again in a minute.')
  if (!res.ok) throw new Error(`USDA search failed (${res.status})`)
  const data = (await res.json()) as { foods?: UsdaFood[] }
  return data.foods ?? []
}

async function search(q: string): Promise<Response> {
  const [generic, branded] = await Promise.all([
    usdaSearch(q, 'Foundation,SR Legacy,Survey (FNDDS)', 15),
    usdaSearch(q, 'Branded', 10),
  ])
  const foods = [...generic, ...branded]
    .map(normalise)
    .filter((f): f is Omit<ApiFood, 'id'> => f !== null)
    .map((f) => ({ ...f, id: `usda:${f.sourceId}` }))
  return json({ foods })
}

async function saveUsdaFood(db: SupabaseClient, fdcId: number): Promise<Response> {
  // Already cached? Return it.
  const existing = await db.from('foods').select('*, food_portions(label, grams)').eq('source', 'usda').eq('source_id', String(fdcId)).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data) return json({ food: rowToFood(existing.data) })

  const res = await fetch(`${USDA}/food/${fdcId}?api_key=${encodeURIComponent(env('USDA_API_KEY'))}`)
  if (res.status === 404) return json({ error: 'Food not found' }, 404)
  if (!res.ok) throw new Error(`USDA lookup failed (${res.status})`)
  const food = normalise((await res.json()) as UsdaFood)
  if (!food) return json({ error: 'This food has no calorie data' }, 422)

  const inserted = await db
    .from('foods')
    .upsert(
      {
        source: 'usda',
        source_id: food.sourceId,
        name: food.name,
        brand: food.brand ?? null,
        kcal_per_100g: food.per100g.kcal,
        protein_per_100g: food.per100g.protein,
        carbs_per_100g: food.per100g.carbs,
        fat_per_100g: food.per100g.fat,
      },
      { onConflict: 'source,source_id' },
    )
    .select('id')
    .single()
  if (inserted.error) throw inserted.error
  if (food.portions.length) {
    const { error } = await db.from('food_portions').insert(food.portions.map((p) => ({ food_id: inserted.data.id, label: p.label, grams: p.grams })))
    if (error) throw error
  }
  return json({ food: { ...food, id: String(inserted.data.id) } })
}

type FoodRow = {
  id: number
  source_id: string
  name: string
  brand: string | null
  kcal_per_100g: number
  protein_per_100g: number
  carbs_per_100g: number
  fat_per_100g: number
  food_portions?: { label: string; grams: number }[]
}

function rowToFood(r: FoodRow): ApiFood {
  return {
    id: String(r.id),
    source: 'usda',
    sourceId: r.source_id,
    name: r.name,
    ...(r.brand ? { brand: r.brand } : {}),
    per100g: { kcal: Number(r.kcal_per_100g), protein: Number(r.protein_per_100g), carbs: Number(r.carbs_per_100g), fat: Number(r.fat_per_100g) },
    portions: (r.food_portions ?? []).map((p) => ({ label: p.label, grams: Number(p.grams) })),
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      if (!(await requireUser(request))) return json({ error: 'Please sign in again.' }, 401)
      const url = new URL(request.url)

      if (request.method === 'GET') {
        const q = (url.searchParams.get('q') ?? '').trim()
        if (q.length < 2) return json({ foods: [] })
        if (q.length > 100) return json({ error: 'Search is too long' }, 400)
        return await search(q)
      }

      if (request.method === 'POST') {
        const body = (await request.json().catch(() => null)) as { fdcId?: unknown } | null
        const fdcId = Number(body?.fdcId)
        if (!Number.isInteger(fdcId) || fdcId <= 0) return json({ error: 'fdcId must be a positive whole number' }, 400)
        const db = createClient(env('VITE_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
        return await saveUsdaFood(db, fdcId)
      }

      return json({ error: 'Method not allowed' }, 405)
    } catch (e) {
      console.error(e)
      return json({ error: e instanceof Error ? e.message : 'Server error' }, 500)
    }
  },
}
