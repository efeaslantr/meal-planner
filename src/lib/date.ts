import type { DateKey } from '../data/types'

/** Dates are handled as local "YYYY-MM-DD" strings so time zones never shift a meal to another day. */
export function toKey(d: Date): DateKey {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function todayKey(): DateKey {
  return toKey(new Date())
}

/** Monday-based week containing `key` */
export function weekOf(key: DateKey): DateKey[] {
  const d = fromKey(key)
  const offset = (d.getDay() + 6) % 7
  const monday = addDays(key, -offset)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export function label(key: DateKey, opts: Intl.DateTimeFormatOptions): string {
  return fromKey(key).toLocaleDateString('en-US', opts)
}

export function relativeLabel(key: DateKey): string {
  const today = todayKey()
  if (key === today) return 'Today'
  if (key === addDays(today, -1)) return 'Yesterday'
  if (key === addDays(today, 1)) return 'Tomorrow'
  return label(key, { weekday: 'long' })
}

/** Age in whole years on a given day (default: today). */
export function ageFrom(birthDate: string, on: DateKey = todayKey()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return 0
  const [by, bm, bd] = birthDate.split('-').map(Number)
  const [y, m, d] = on.split('-').map(Number)
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0)
}
