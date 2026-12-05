import { Loader2, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Food } from '../data/types'
import { fmtKcal } from '../lib/nutrition'
import { useApp } from '../state/useApp'
import { MacroLine } from './Macros'
import { Input, SourceBadge } from './ui'

/**
 * Search box + results. Waits until you stop typing (debounce) so we don't call USDA on every key,
 * then saves the picked USDA food into our database before handing it back.
 */
export function FoodPicker({ onPick }: { onPick: (f: Food) => void }) {
  const { searchFoods, resolveFood, demo } = useApp()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<Food[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [picking, setPicking] = useState<string | null>(null)
  const term = q.trim()

  useEffect(() => {
    const ctrl = new AbortController()
    const timer = setTimeout(
      () => {
        setLoading(true)
        setError(null)
        searchFoods(term, ctrl.signal)
          .then(setResults)
          .catch((e) => !ctrl.signal.aborted && setError(e instanceof Error ? e.message : 'Search failed'))
          .finally(() => !ctrl.signal.aborted && setLoading(false))
      },
      term.length >= 2 && !demo ? 400 : 0,
    )
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [term, searchFoods, demo])

  async function pick(f: Food) {
    setPicking(f.id)
    setError(null)
    try {
      onPick(await resolveFood(f))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add this food')
    } finally {
      setPicking(null)
    }
  }

  const hint = !demo && term.length < 2
  return (
    <div>
      <div className="relative mb-3">
        <Search size={18} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
        <Input autoFocus placeholder="Search foods, e.g. chicken breast" value={q} onChange={(e) => setQ(e.target.value)} className="pr-10 pl-10" />
        {loading && <Loader2 size={18} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-slate-400" />}
      </div>
      {error && <p className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      {hint && results.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">Type at least 2 letters to search the USDA food database.</p>
      ) : !loading && results.length === 0 && term ? (
        <p className="py-6 text-center text-sm text-slate-500">No foods match “{q}”. Try another word in English, or add it in the Custom tab.</p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/70">
          {results.map((f) => (
            <li key={f.id}>
              <button disabled={picking !== null} onClick={() => pick(f)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 disabled:opacity-60">
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    <span className="line-clamp-2">{f.name}</span>
                    <SourceBadge source={f.source} />
                  </p>
                  {f.brand && <p className="truncate text-xs text-slate-400">{f.brand}</p>}
                  <MacroLine m={f.per100g} />
                </div>
                <span className="text-right text-sm font-semibold tabular-nums">
                  {picking === f.id ? <Loader2 size={18} className="animate-spin text-slate-400" /> : fmtKcal(f.per100g.kcal)}
                  {picking !== f.id && <span className="block text-[11px] font-normal text-slate-500">kcal/100 g</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {!demo && <p className="mt-3 text-center text-[11px] text-slate-400">Food data: USDA FoodData Central</p>}
    </div>
  )
}
