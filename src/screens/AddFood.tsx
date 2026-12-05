import { ArrowLeft } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { FoodPicker } from '../components/FoodPicker'
import { MacroLine, MacroTiles } from '../components/Macros'
import { Button, Card, Field, Input, Segmented, Select } from '../components/ui'
import { MEAL_LABELS, MEAL_ORDER, type Food, type MealType, type Recipe } from '../data/types'
import { relativeLabel } from '../lib/date'
import { fmtKcal, perServing, scale } from '../lib/nutrition'
import { useApp } from '../state/useApp'

type Tab = 'foods' | 'recipes' | 'custom'
type Picked = { kind: 'food'; food: Food } | { kind: 'recipe'; recipe: Recipe }

export function AddFood() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const app = useApp()
  const date = params.get('date') ?? app.selectedDate
  const [meal, setMeal] = useState<MealType>((params.get('meal') as MealType) ?? 'breakfast')
  const [tab, setTab] = useState<Tab>('foods')
  const [picked, setPicked] = useState<Picked | null>(null)

  return (
    <div>
      <header className="mb-4 flex items-center gap-2">
        <button aria-label="Back" onClick={() => (picked ? setPicked(null) : navigate(-1))} className="-ml-2 rounded-full p-2 hover:bg-slate-200/60">
          <ArrowLeft size={22} />
        </button>
        <div>
          <h1 className="text-xl font-bold tracking-tight">Add food</h1>
          <p className="text-sm text-slate-500">
            {MEAL_LABELS[meal]} · {relativeLabel(date)}
          </p>
        </div>
      </header>

      {picked ? (
        <AmountPanel
          picked={picked}
          meal={meal}
          onMeal={setMeal}
          onAdd={(entry) => {
            app.addEntry(date, entry)
            app.setSelectedDate(date)
            navigate('/')
          }}
        />
      ) : (
        <>
          <div className="mb-4">
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'foods', label: 'Foods' },
                { value: 'recipes', label: 'My recipes' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
          </div>
          {tab === 'foods' && <FoodPicker onPick={(food) => setPicked({ kind: 'food', food })} />}
          {tab === 'recipes' && <RecipeList onPick={(recipe) => setPicked({ kind: 'recipe', recipe })} />}
          {tab === 'custom' && <CustomFoodForm onCreated={(food) => setPicked({ kind: 'food', food })} />}
        </>
      )}
    </div>
  )
}

function RecipeList({ onPick }: { onPick: (r: Recipe) => void }) {
  const { recipes, foodMap } = useApp()
  if (recipes.length === 0) return <p className="py-6 text-center text-sm text-slate-500">No recipes yet. Create one in the Recipes tab.</p>
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
      {recipes.map((r) => {
        const one = perServing(r, foodMap)
        return (
          <li key={r.id}>
            <button onClick={() => onPick(r)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.name}</p>
                <MacroLine m={one} />
              </div>
              <span className="text-right text-sm font-semibold tabular-nums">
                {fmtKcal(one.kcal)}
                <span className="block text-[11px] font-normal text-slate-500">kcal/serving</span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function AmountPanel({
  picked,
  meal,
  onMeal,
  onAdd,
}: {
  picked: Picked
  meal: MealType
  onMeal: (m: MealType) => void
  onAdd: (entry: { meal: MealType; kind: 'food'; foodId: string; grams: number } | { meal: MealType; kind: 'recipe'; recipeId: string; servings: number }) => void
}) {
  const { foodMap } = useApp()
  // For foods: unit is "g" or the index of a portion; quantity multiplies the unit.
  const [unit, setUnit] = useState('g')
  const [qty, setQty] = useState(picked.kind === 'food' ? '100' : '1')
  const n = Number(qty.replace(',', '.')) || 0

  let grams = 0
  let preview
  if (picked.kind === 'food') {
    const portion = unit === 'g' ? null : picked.food.portions[Number(unit)]
    grams = portion ? portion.grams * n : n
    preview = scale(picked.food.per100g, grams)
  } else {
    const one = perServing(picked.recipe, foodMap)
    preview = { kcal: one.kcal * n, protein: one.protein * n, carbs: one.carbs * n, fat: one.fat * n }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-semibold">{picked.kind === 'food' ? picked.food.name : picked.recipe.name}</h2>
        <p className="mb-4 text-sm text-slate-500">
          {picked.kind === 'food' ? `${fmtKcal(picked.food.per100g.kcal)} kcal per 100 g` : `Makes ${picked.recipe.servings} servings`}
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={picked.kind === 'food' ? 'Amount' : 'Servings'}>
            <Input inputMode="decimal" value={qty} onChange={(e) => setQty(e.target.value)} />
          </Field>
          {picked.kind === 'food' && (
            <Field label="Unit">
              <Select value={unit} onChange={(e) => setUnit(e.target.value)}>
                <option value="g">grams</option>
                {picked.food.portions.map((p, i) => (
                  <option key={p.label} value={String(i)}>
                    {p.label} ({p.grams} g)
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>
        {picked.kind === 'food' && unit !== 'g' && <p className="mt-2 text-xs text-slate-500">= {Math.round(grams * 10) / 10} g</p>}
      </Card>

      <Card>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">This adds</h3>
        <MacroTiles m={preview} />
      </Card>

      <Field label="Meal">
        <Select value={meal} onChange={(e) => onMeal(e.target.value as MealType)}>
          {MEAL_ORDER.map((m) => (
            <option key={m} value={m}>
              {MEAL_LABELS[m]}
            </option>
          ))}
        </Select>
      </Field>

      <Button
        full
        disabled={n <= 0}
        onClick={() =>
          picked.kind === 'food'
            ? onAdd({ meal, kind: 'food', foodId: picked.food.id, grams })
            : onAdd({ meal, kind: 'recipe', recipeId: picked.recipe.id, servings: n })
        }
      >
        Add to {MEAL_LABELS[meal]}
      </Button>
    </div>
  )
}

function CustomFoodForm({ onCreated }: { onCreated: (f: Food) => void }) {
  const { addCustomFood } = useApp()
  const [name, setName] = useState('')
  const [v, setV] = useState({ kcal: '', protein: '', carbs: '', fat: '' })
  const num = (s: string) => Number(s.replace(',', '.')) || 0
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const valid = name.trim() !== '' && num(v.kcal) > 0 && num(v.kcal) < 1000

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const food = await addCustomFood({
        name: name.trim(),
        per100g: { kcal: num(v.kcal), protein: num(v.protein), carbs: num(v.carbs), fat: num(v.fat) },
        portions: [],
      })
      onCreated(food)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this food')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-sm text-slate-500">Add a food that is missing, e.g. a local dish. Use the values from the label, per 100 g.</p>
      <Field label="Name">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Homemade börek" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {(
          [
            ['kcal', 'Calories (kcal)'],
            ['protein', 'Protein (g)'],
            ['carbs', 'Carbs (g)'],
            ['fat', 'Fat (g)'],
          ] as const
        ).map(([k, l]) => (
          <Field key={k} label={l}>
            <Input inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          </Field>
        ))}
      </div>
      {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      <Button type="submit" full disabled={!valid || busy}>
        {busy ? 'Saving…' : 'Save and continue'}
      </Button>
    </form>
  )
}
