import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FoodPicker } from '../components/FoodPicker'
import { MacroLine, MacroTiles } from '../components/Macros'
import { Button, Card, Field, Input, PageTitle } from '../components/ui'
import type { Recipe } from '../data/types'
import { fmtG, fmtKcal, perServing, recipeTotal, scale } from '../lib/nutrition'
import { newId } from '../lib/id'
import { useApp } from '../state/useApp'

export function Recipes() {
  const { recipes, foodMap } = useApp()
  return (
    <div>
      <PageTitle
        title="Recipes"
        subtitle="Build a dish once, log it in one tap."
        action={
          <Link to="/recipes/new" className="inline-flex items-center gap-1 rounded-xl bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            <Plus size={18} /> New
          </Link>
        }
      />
      {recipes.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">No recipes yet. Tap New to create your first one.</p>
        </Card>
      ) : (
        <ul className="space-y-3">
          {recipes.map((r) => {
            const one = perServing(r, foodMap)
            return (
              <li key={r.id}>
                <Link to={`/recipes/${r.id}`} className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/70 hover:ring-brand-500">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold">{r.name}</h2>
                      <p className="text-xs text-slate-500">
                        {r.ingredients.length} ingredients · {r.servings} servings
                      </p>
                    </div>
                    <span className="text-right font-semibold tabular-nums">
                      {fmtKcal(one.kcal)}
                      <span className="block text-[11px] font-normal text-slate-500">kcal/serving</span>
                    </span>
                  </div>
                  <MacroLine m={one} className="mt-2 block" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function RecipeEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { recipeMap, foodMap, foods, saveRecipe } = useApp()
  const existing = id && id !== 'new' ? recipeMap.get(id) : undefined
  const [draft, setDraft] = useState<Recipe>(existing ?? { id: newId('recipe'), name: '', servings: 1, ingredients: [] })
  const [picking, setPicking] = useState(false)

  const total = recipeTotal(draft, foodMap)
  const one = perServing(draft, foodMap)
  const valid = draft.name.trim() !== '' && draft.servings > 0 && draft.ingredients.length > 0

  const setGrams = (i: number, grams: number) =>
    setDraft({ ...draft, ingredients: draft.ingredients.map((x, j) => (j === i ? { ...x, grams } : x)) })

  if (picking) {
    return (
      <div>
        <header className="mb-4 flex items-center gap-2">
          <button aria-label="Back" onClick={() => setPicking(false)} className="-ml-2 rounded-full p-2 hover:bg-slate-200/60">
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-xl font-bold tracking-tight">Add ingredient</h1>
        </header>
        <FoodPicker
          foods={foods}
          onPick={(f) => {
            setDraft({ ...draft, ingredients: [...draft.ingredients, { foodId: f.id, grams: 100 }] })
            setPicking(false)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex items-center gap-2">
        <button aria-label="Back" onClick={() => navigate('/recipes')} className="-ml-2 rounded-full p-2 hover:bg-slate-200/60">
          <ArrowLeft size={22} />
        </button>
        <h1 className="text-xl font-bold tracking-tight">{existing ? 'Edit recipe' : 'New recipe'}</h1>
      </header>

      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Field label="Name">
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Red lentil soup" />
          </Field>
        </div>
        <Field label="Servings">
          <Input inputMode="numeric" value={draft.servings || ''} onChange={(e) => setDraft({ ...draft, servings: Number(e.target.value) || 0 })} />
        </Field>
      </div>

      <Card className="p-0">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h2 className="font-semibold">Ingredients</h2>
          <span className="text-xs text-slate-500">raw weight</span>
        </div>
        {draft.ingredients.length === 0 ? (
          <p className="px-4 pb-3 text-sm text-slate-400">No ingredients yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 border-t border-slate-100">
            {draft.ingredients.map((ing, i) => {
              const food = foodMap.get(ing.foodId)
              const m = food ? scale(food.per100g, ing.grams) : null
              return (
                <li key={`${ing.foodId}-${i}`} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{food?.name ?? 'Unknown food'}</p>
                    <p className="text-xs tabular-nums text-slate-500">{m ? `${fmtKcal(m.kcal)} kcal · P ${fmtG(m.protein)} g` : ''}</p>
                  </div>
                  <div className="flex w-24 items-center gap-1">
                    <Input inputMode="decimal" aria-label="Grams" value={ing.grams || ''} onChange={(e) => setGrams(i, Number(e.target.value) || 0)} className="px-2 py-1.5 text-right text-sm" />
                    <span className="text-xs text-slate-500">g</span>
                  </div>
                  <button
                    aria-label="Remove ingredient"
                    onClick={() => setDraft({ ...draft, ingredients: draft.ingredients.filter((_, j) => j !== i) })}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
        <div className="border-t border-slate-100 p-2">
          <Button variant="ghost" full onClick={() => setPicking(true)}>
            <Plus size={18} /> Add ingredient
          </Button>
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 text-sm font-semibold text-slate-700">Per serving</h3>
        <MacroTiles m={one} />
        <p className="mt-3 text-xs tabular-nums text-slate-500">
          Whole recipe: {fmtKcal(total.kcal)} kcal · P {fmtG(total.protein)} g · C {fmtG(total.carbs)} g · F {fmtG(total.fat)} g
        </p>
      </Card>

      <Button
        full
        disabled={!valid}
        onClick={() => {
          saveRecipe({ ...draft, name: draft.name.trim() })
          navigate('/recipes')
        }}
      >
        Save recipe
      </Button>
    </div>
  )
}
