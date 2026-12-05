import { Search } from 'lucide-react'
import { useState } from 'react'
import type { Food } from '../data/types'
import { fmtKcal } from '../lib/nutrition'
import { MacroLine } from './Macros'
import { Input, SourceBadge } from './ui'

/** Search box + food list. Phase D swaps the local filter for a USDA search. */
export function FoodPicker({ foods, onPick }: { foods: Food[]; onPick: (f: Food) => void }) {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const results = term ? foods.filter((f) => f.name.toLowerCase().includes(term)) : foods
  return (
    <div>
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
        <Input autoFocus placeholder="Search foods, e.g. chicken" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
      </div>
      {results.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">No foods match “{q}”. Try the Custom tab to add your own.</p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {results.map((f) => (
            <li key={f.id}>
              <button onClick={() => onPick(f)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-medium">
                    <span className="truncate">{f.name}</span>
                    <SourceBadge source={f.source} />
                  </p>
                  <MacroLine m={f.per100g} />
                </div>
                <span className="text-right text-sm font-semibold tabular-nums">
                  {fmtKcal(f.per100g.kcal)}
                  <span className="block text-[11px] font-normal text-slate-500">kcal/100 g</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
