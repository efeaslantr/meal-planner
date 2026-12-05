import type { Profile } from '../data/types'

/** Ranges match the database checks in supabase/migrations/0001_init.sql. */
export function isProfileValid(p: Profile): boolean {
  return p.age >= 18 && p.age <= 110 && p.heightCm >= 100 && p.heightCm <= 250 && p.weightKg >= 30 && p.weightKg <= 300
}
