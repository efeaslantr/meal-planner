import type { ActivityLevel } from './types'

export const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'Sedentary (desk job, little exercise)' },
  { value: 'light', label: 'Light (1–3 workouts a week)' },
  { value: 'moderate', label: 'Moderate (3–5 workouts a week)' },
  { value: 'very', label: 'Very active (6–7 workouts a week)' },
  { value: 'extra', label: 'Athlete (2 sessions a day)' },
]
