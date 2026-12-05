import type { Macros } from '../data/types'
import { fmtG, fmtKcal } from '../lib/nutrition'

const MACROS = [
  { key: 'protein', label: 'Protein', color: 'bg-protein', text: 'text-protein' },
  { key: 'carbs', label: 'Carbs', color: 'bg-carbs', text: 'text-carbs' },
  { key: 'fat', label: 'Fat', color: 'bg-fat', text: 'text-fat' },
] as const

/** Calorie ring: how much of today's target is eaten, with the remaining number in the middle. */
export function CalorieRing({ eaten, target }: { eaten: number; target: number }) {
  const r = 52
  const c = 2 * Math.PI * r
  const ratio = target > 0 ? Math.min(eaten / target, 1) : 0
  const over = eaten > target
  const left = target - eaten
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke="currentColor" strokeWidth="10" className="text-slate-100" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className={`transition-[stroke-dashoffset] duration-500 ${over ? 'stroke-rose-500' : 'stroke-brand-500'}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tabular-nums">{fmtKcal(Math.abs(left))}</span>
        <span className="text-xs text-slate-500">{over ? 'kcal over' : 'kcal left'}</span>
      </div>
    </div>
  )
}

/** One bar per macro: eaten / target grams. */
export function MacroBars({ eaten, target }: { eaten: Macros; target: Macros }) {
  return (
    <div className="flex-1 space-y-3">
      {MACROS.map((m) => {
        const pct = target[m.key] > 0 ? Math.min((eaten[m.key] / target[m.key]) * 100, 100) : 0
        return (
          <div key={m.key}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="font-medium text-slate-700">{m.label}</span>
              <span className="tabular-nums text-slate-500">
                {fmtG(eaten[m.key])} / {fmtG(target[m.key])} g
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full ${m.color} transition-[width] duration-500`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Compact one-line macro summary, e.g. under a food name. */
export function MacroLine({ m, className = '' }: { m: Macros; className?: string }) {
  return (
    <span className={`text-xs tabular-nums text-slate-500 ${className}`}>
      <span className="text-protein">P</span> {fmtG(m.protein)} · <span className="text-carbs">C</span> {fmtG(m.carbs)} ·{' '}
      <span className="text-fat">F</span> {fmtG(m.fat)}
    </span>
  )
}

/** Four tiles: kcal + 3 macros. Used for previews before adding food and for recipe totals. */
export function MacroTiles({ m }: { m: Macros }) {
  return (
    <div className="grid grid-cols-4 gap-2 text-center">
      <Tile value={fmtKcal(m.kcal)} unit="kcal" label="Calories" className="text-slate-900" />
      {MACROS.map((x) => (
        <Tile key={x.key} value={fmtG(m[x.key])} unit="g" label={x.label} className={x.text} />
      ))}
    </div>
  )
}

function Tile({ value, unit, label, className }: { value: string; unit: string; label: string; className: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-1 py-2">
      <div className={`text-lg font-bold tabular-nums ${className}`}>
        {value}
        <span className="ml-0.5 text-xs font-medium text-slate-400">{unit}</span>
      </div>
      <div className="text-[11px] text-slate-500">{label}</div>
    </div>
  )
}
