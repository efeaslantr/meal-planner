import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { MacroTiles } from '../components/Macros'
import { Button, Card, Field, Input, Segmented, Select } from '../components/ui'
import { ACTIVITY_OPTIONS } from '../data/options'
import type { ActivityLevel, Profile } from '../data/types'
import { ageFrom, todayKey } from '../lib/date'
import { isProfileValid } from '../lib/profile'
import { bmr, dailyTarget, fmtKcal, targetWarning, tdee } from '../lib/nutrition'
import { useApp } from '../state/useApp'


/** Profile form shared by onboarding and the profile screen. */
export function ProfileForm({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => onChange({ ...value, [k]: v })
  const num = (s: string) => (s === '' ? 0 : Number(s.replace(',', '.')) || 0)
  return (
    <div className="space-y-4">
      <Field label="Sex" hint="Used only for the calorie formula.">
        <Segmented
          value={value.sex}
          onChange={(v) => set('sex', v)}
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ]}
        />
      </Field>
      <Field label="Birth date" hint={value.age ? `${value.age} years old` : undefined}>
        <Input
          type="date"
          max={todayKey()}
          value={value.birthDate}
          onChange={(e) => onChange({ ...value, birthDate: e.target.value, age: ageFrom(e.target.value) })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Height (cm)">
          <Input inputMode="numeric" value={value.heightCm || ''} onChange={(e) => set('heightCm', num(e.target.value))} />
        </Field>
        <Field label="Weight (kg)">
          <Input inputMode="decimal" value={value.weightKg || ''} onChange={(e) => set('weightKg', num(e.target.value))} />
        </Field>
      </div>
      <Field label="Activity level">
        <Select value={value.activity} onChange={(e) => set('activity', e.target.value as ActivityLevel)}>
          {ACTIVITY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Goal">
        <Segmented
          value={value.goal}
          onChange={(v) => set('goal', v)}
          options={[
            { value: 'cut', label: 'Lose fat' },
            { value: 'maintain', label: 'Maintain' },
            { value: 'bulk', label: 'Build muscle' },
          ]}
        />
      </Field>
    </div>
  )
}

export function TargetSummary({ profile }: { profile: Profile }) {
  if (!isProfileValid(profile)) {
    return <p className="text-sm text-slate-500">Enter your details to see a suggested target. This app is for adults (18+); height 100–250 cm, weight 30–300 kg.</p>
  }
  const warning = targetWarning(profile)
  return (
    <div className="space-y-3">
      <MacroTiles m={dailyTarget(profile)} />
      {warning && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">{warning}</p>}
      <p className="text-xs text-slate-500">
        BMR {fmtKcal(bmr(profile))} kcal · maintenance {fmtKcal(tdee(profile))} kcal. Estimates for information only, not medical
        advice. Talk to a doctor or registered dietitian before changing your diet.
      </p>
    </div>
  )
}

export function Onboarding() {
  const { profile, saveProfile, signedIn, onboarded } = useApp()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Profile>(profile)
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!signedIn) return <Navigate to="/login" replace />
  if (onboarded) return <Navigate to="/" replace />

  async function start() {
    setBusy(true)
    setError(null)
    const res = await saveProfile(draft, true)
    setBusy(false)
    if (res.ok) navigate('/')
    else setError(res.message)
  }

  return (
    <div>
      <p className="text-sm font-semibold text-brand-600">Step 1 of 1</p>
      <h1 className="mb-1 text-2xl font-bold tracking-tight">Set your daily target</h1>
      <p className="mb-6 text-sm text-slate-500">We use this to suggest calories and macros. You can change it anytime.</p>
      <ProfileForm value={draft} onChange={setDraft} />
      <Card className="mt-6">
        <h2 className="mb-3 font-semibold">Your suggested daily target</h2>
        <TargetSummary profile={draft} />
      </Card>
      <label className="mt-6 flex items-start gap-3 text-sm text-slate-600">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
        <span>
          I agree that this app stores my body measurements and goal to calculate my targets. Only I can see them. I have read the{' '}
          <Link to="/privacy" className="font-medium text-brand-700 underline">
            privacy policy
          </Link>{' '}
          and{' '}
          <Link to="/disclaimer" className="font-medium text-brand-700 underline">
            health disclaimer
          </Link>
          .
        </span>
      </label>
      {error && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
      <Button full className="mt-6" disabled={!isProfileValid(draft) || !consent || busy} onClick={start}>
        {busy ? 'Saving…' : 'Start planning'}
      </Button>
    </div>
  )
}
