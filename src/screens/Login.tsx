import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Field, Input, Segmented } from '../components/ui'
import { useApp } from '../state/useApp'

export function Login() {
  const { signIn, onboarded } = useApp()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')

  function submit(e: FormEvent) {
    e.preventDefault()
    // Prototype: any input signs in. Real auth arrives with Supabase in phase C.
    signIn()
    navigate(onboarded ? '/' : '/onboarding')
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
          onChange={setMode}
          options={[
            { value: 'signup', label: 'Create account' },
            { value: 'signin', label: 'Sign in' },
          ]}
        />
        <Field label="Email">
          <Input type="email" autoComplete="email" placeholder="you@example.com" />
        </Field>
        <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
          <Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="••••••••" />
        </Field>
        <Button type="submit" full>
          {mode === 'signup' ? 'Create account' : 'Sign in'}
        </Button>
        <p className="text-center text-xs text-slate-500">Prototype: any email and password will work.</p>
      </form>
    </div>
  )
}
