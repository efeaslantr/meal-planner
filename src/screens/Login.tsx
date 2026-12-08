import { LegalLinks } from './Legal'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Button, Field, Input, Segmented } from '../components/ui'
import { useApp, type AuthMode } from '../state/useApp'

export function Login() {
  const { authenticate, signInAsGuest, signedIn, onboarded, demo, loading } = useApp()
  const [mode, setMode] = useState<AuthMode>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkEmail, setCheckEmail] = useState(false)

  // Once signed in (also after clicking the email link), move on.
  if (signedIn && !loading) return <Navigate to={onboarded ? '/' : '/onboarding'} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!demo && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setBusy(true)
    const res = await authenticate(mode, email.trim(), password)
    setBusy(false)
    if (!res.ok) setError(res.message)
    else if (res.needsEmailConfirm) setCheckEmail(true)
  }

  async function guest() {
    setError(null)
    setBusy(true)
    const res = await signInAsGuest()
    setBusy(false)
    if (!res.ok) setError(res.message)
  }

  if (checkEmail) {
    return (
      <div className="flex min-h-[85dvh] flex-col justify-center text-center">
        <h1 className="text-2xl font-bold tracking-tight">Check your email</h1>
        <p className="mt-2 text-slate-500">
          We sent a confirmation link to <span className="font-medium text-slate-900">{email}</span>. Open it on this device to finish signing up.
        </p>
        <Button variant="ghost" className="mt-6" onClick={() => (setCheckEmail(false), setMode('signin'))}>
          Back to sign in
        </Button>
      </div>
    )
  }

  return (
    <div className="flex min-h-[85dvh] flex-col justify-center">
      <div className="mb-8 text-center">
        <img src="/pwa-192.png" alt="" className="mx-auto mb-4 h-16 w-16 rounded-2xl" />
        <h1 className="text-3xl font-bold tracking-tight">Macro Meal Planner</h1>
        <p className="mt-2 text-slate-500">Plan your meals. Hit your macros.</p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <Segmented
          value={mode}
          onChange={(m) => (setMode(m), setError(null))}
          options={[
            { value: 'signup', label: 'Create account' },
            { value: 'signin', label: 'Sign in' },
          ]}
        />
        <Field label="Email">
          <Input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
          <Input
            type="password"
            required
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</p>}
        <Button type="submit" full disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
        </Button>
        {demo && <p className="text-center text-xs text-slate-500">Demo mode: no database connected, any email and password will work.</p>}
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" />
      </div>
      <Button variant="secondary" full disabled={busy} onClick={guest}>
        Continue as guest
      </Button>
      <p className="mt-2 text-center text-xs text-slate-500">No email needed. Your data is kept on this browser only.</p>
      <LegalLinks className="mt-8" />
    </div>
  )
}
