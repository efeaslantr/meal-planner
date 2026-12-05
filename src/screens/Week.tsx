import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MacroLine } from '../components/Macros'
import { Card, PageTitle } from '../components/ui'
import { addDays, label, todayKey, weekOf } from '../lib/date'
import { dayTotal, fmtKcal } from '../lib/nutrition'
import { useApp } from '../state/useApp'

export function Week() {
  const { plan, foodMap, recipeMap, target, selectedDate, setSelectedDate } = useApp()
  const navigate = useNavigate()
  const days = weekOf(selectedDate)
  const totals = days.map((d) => dayTotal(plan[d] ?? [], foodMap, recipeMap))
  const logged = totals.filter((t) => t.kcal > 0)
  const avg = logged.length ? logged.reduce((s, t) => s + t.kcal, 0) / logged.length : 0
  const today = todayKey()

  return (
    <div className="space-y-4">
      <PageTitle title="Week" subtitle={`${label(days[0], { month: 'short', day: 'numeric' })} – ${label(days[6], { month: 'short', day: 'numeric' })}`} />

      <div className="flex items-center justify-between">
        <button aria-label="Previous week" onClick={() => setSelectedDate(addDays(selectedDate, -7))} className="rounded-full p-2 hover:bg-slate-200/60">
          <ChevronLeft size={22} />
        </button>
        <p className="text-sm text-slate-500">
          Average <span className="font-semibold tabular-nums text-slate-900">{fmtKcal(avg)}</span> kcal on {logged.length} planned day
          {logged.length === 1 ? '' : 's'}
        </p>
        <button aria-label="Next week" onClick={() => setSelectedDate(addDays(selectedDate, 7))} className="rounded-full p-2 hover:bg-slate-200/60">
          <ChevronRight size={22} />
        </button>
      </div>

      <Card className="p-0">
        <ul className="divide-y divide-slate-100">
          {days.map((d, i) => {
            const t = totals[i]
            const pct = target.kcal > 0 ? Math.min((t.kcal / target.kcal) * 100, 100) : 0
            const diff = t.kcal - target.kcal
            const over = diff > 100
            return (
              <li key={d}>
                <button
                  onClick={() => {
                    setSelectedDate(d)
                    navigate('/')
                  }}
                  className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-slate-50"
                >
                  <div className="w-12 shrink-0 text-center">
                    <p className={`text-xs font-medium ${d === today ? 'text-brand-600' : 'text-slate-500'}`}>{label(d, { weekday: 'short' })}</p>
                    <p className={`text-lg font-bold ${d === today ? 'text-brand-600' : ''}`}>{label(d, { day: 'numeric' })}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-semibold tabular-nums">{t.kcal > 0 ? `${fmtKcal(t.kcal)} kcal` : 'Not planned'}</span>
                      {t.kcal > 0 && (
                        <span className={`text-xs tabular-nums ${over ? 'text-rose-600' : 'text-slate-500'}`}>
                          {diff > 0 ? '+' : ''}
                          {fmtKcal(diff)}
                        </span>
                      )}
                    </div>
                    <div className="mb-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div className={`h-full rounded-full ${over ? 'bg-rose-500' : 'bg-brand-500'}`} style={{ width: `${pct}%` }} />
                    </div>
                    {t.kcal > 0 && <MacroLine m={t} />}
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </Card>
      <p className="text-center text-xs text-slate-500">Tap a day to open it. Target: {fmtKcal(target.kcal)} kcal a day.</p>
    </div>
  )
}
