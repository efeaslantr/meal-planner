import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CalorieRing, MacroBars, MacroLine } from '../components/Macros'
import { Card } from '../components/ui'
import { MEAL_LABELS, MEAL_ORDER, type MealEntry } from '../data/types'
import { addDays, label, relativeLabel } from '../lib/date'
import { dayTotal, entryMacros, fmtG, fmtKcal, sum } from '../lib/nutrition'
import { useApp } from '../state/useApp'

export function Today() {
  const { plan, selectedDate, setSelectedDate, foodMap, recipeMap, target, removeEntry } = useApp()
  const entries = plan[selectedDate] ?? []
  const total = dayTotal(entries, foodMap, recipeMap)

  const entryName = (e: MealEntry) => (e.kind === 'food' ? foodMap.get(e.foodId)?.name : recipeMap.get(e.recipeId)?.name) ?? 'Unknown'
  const entryAmount = (e: MealEntry) => (e.kind === 'food' ? `${fmtG(e.grams)} g` : `${fmtG(e.servings)} serving${e.servings === 1 ? '' : 's'}`)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <button aria-label="Previous day" onClick={() => setSelectedDate(addDays(selectedDate, -1))} className="rounded-full p-2 hover:bg-slate-200/60">
          <ChevronLeft size={22} />
        </button>
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">{relativeLabel(selectedDate)}</h1>
          <p className="text-sm text-slate-500">{label(selectedDate, { month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>
        <button aria-label="Next day" onClick={() => setSelectedDate(addDays(selectedDate, 1))} className="rounded-full p-2 hover:bg-slate-200/60">
          <ChevronRight size={22} />
        </button>
      </header>

      <Card className="flex items-center gap-5">
        <CalorieRing eaten={total.kcal} target={target.kcal} />
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-xs text-slate-500">
            <span className="font-semibold tabular-nums text-slate-900">{fmtKcal(total.kcal)}</span> of {fmtKcal(target.kcal)} kcal
          </p>
          <MacroBars eaten={total} target={target} />
        </div>
      </Card>

      {MEAL_ORDER.map((meal) => {
        const items = entries.filter((e) => e.meal === meal)
        const mealTotal = sum(items.map((e) => entryMacros(e, foodMap, recipeMap)))
        return (
          <Card key={meal} className="p-0">
            <div className="flex items-center justify-between px-4 pt-3 pb-2">
              <div>
                <h2 className="font-semibold">{MEAL_LABELS[meal]}</h2>
                <p className="text-xs tabular-nums text-slate-500">{fmtKcal(mealTotal.kcal)} kcal</p>
              </div>
              <Link
                to={`/add?meal=${meal}&date=${selectedDate}`}
                aria-label={`Add to ${MEAL_LABELS[meal]}`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100"
              >
                <Plus size={20} />
              </Link>
            </div>
            {items.length === 0 ? (
              <p className="px-4 pb-4 text-sm text-slate-400">Nothing planned yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100 border-t border-slate-100">
                {items.map((e) => {
                  const m = entryMacros(e, foodMap, recipeMap)
                  return (
                    <li key={e.id} className="flex items-center gap-3 px-4 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{entryName(e)}</p>
                        <p className="text-xs text-slate-500">
                          {entryAmount(e)} · <MacroLine m={m} />
                        </p>
                      </div>
                      <span className="text-sm font-semibold tabular-nums">{fmtKcal(m.kcal)}</span>
                      <button aria-label="Remove" onClick={() => removeEntry(selectedDate, e.id)} className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 size={16} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        )
      })}
    </div>
  )
}
