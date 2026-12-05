import type { SupabaseClient } from '@supabase/supabase-js'
import type { ActivityLevel, Goal, Macros, Profile } from '../data/types'
import { ageFrom, todayKey } from './date'

/** Reads and writes the profile and daily target tables (roadmap section 5). */

type ProfileRow = {
  id: string
  display_name: string | null
  sex: 'male' | 'female'
  birth_date: string
  height_cm: number
  weight_kg: number
  activity_level: ActivityLevel
  goal: Goal
}

export function rowToProfile(r: ProfileRow): Profile {
  return {
    name: r.display_name ?? '',
    sex: r.sex,
    birthDate: r.birth_date,
    age: ageFrom(r.birth_date),
    heightCm: Number(r.height_cm),
    weightKg: Number(r.weight_kg),
    activity: r.activity_level,
    goal: r.goal,
  }
}

export async function loadProfile(db: SupabaseClient, userId: string): Promise<Profile | null> {
  const { data, error } = await db.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data ? rowToProfile(data as ProfileRow) : null
}

/**
 * Saves the profile and today's target. Re-saving on the same day replaces that day's target.
 * `consent` is true only from onboarding, where the user ticks the health-data consent box.
 */
export async function saveProfileAndTarget(db: SupabaseClient, userId: string, p: Profile, target: Macros, consent: boolean): Promise<void> {
  const fields = {
    display_name: p.name || null,
    sex: p.sex,
    birth_date: p.birthDate,
    height_cm: p.heightCm,
    weight_kg: p.weightKg,
    activity_level: p.activity,
    goal: p.goal,
  }
  const { error: pErr } = consent
    ? await db.from('profiles').upsert({ id: userId, ...fields, health_data_consent_at: new Date().toISOString() })
    : await db.from('profiles').update(fields).eq('id', userId)
  if (pErr) throw pErr
  const { error: tErr } = await db.from('daily_targets').upsert(
    {
      user_id: userId,
      calories_kcal: Math.round(target.kcal),
      protein_g: Math.round(target.protein * 10) / 10,
      carbs_g: Math.round(target.carbs * 10) / 10,
      fat_g: Math.round(target.fat * 10) / 10,
      valid_from: todayKey(),
    },
    { onConflict: 'user_id,valid_from' },
  )
  if (tErr) throw tErr
}
