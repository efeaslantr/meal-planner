import { Download, LogOut, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, PageTitle } from '../components/ui'
import type { Profile as ProfileT } from '../data/types'
import { useApp } from '../state/useApp'
import { isProfileValid } from '../lib/profile'
import { ProfileForm, TargetSummary } from './Onboarding'

export function Profile() {
  const { profile, saveProfile, signOut, email, demo } = useApp()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileT>(profile)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile)

  async function save() {
    setBusy(true)
    setMsg(null)
    const res = await saveProfile(draft, false)
    setBusy(false)
    setMsg(res.ok ? { ok: true, text: 'Saved. Your new target applies from today.' } : { ok: false, text: res.message })
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Profile" subtitle={demo ? 'Demo mode' : (email ?? undefined)} />

      <Card>
        <ProfileForm value={draft} onChange={setDraft} />
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Daily target</h2>
        <TargetSummary profile={draft} />
      </Card>

      {msg && (
        <p className={`rounded-xl p-3 text-sm ring-1 ${msg.ok ? 'bg-brand-50 text-brand-700 ring-brand-100' : 'bg-rose-50 text-rose-700 ring-rose-200'}`}>{msg.text}</p>
      )}
      <Button full disabled={!dirty || !isProfileValid(draft) || busy} onClick={save}>
        {busy ? 'Saving…' : 'Save changes'}
      </Button>

      <Card className="space-y-2">
        <h2 className="font-semibold">Your data</h2>
        <p className="text-sm text-slate-500">You can download or delete everything you have entered at any time.</p>
        <Button variant="secondary" full disabled title="Available in phase G">
          <Download size={18} /> Export my data
        </Button>
        <Button variant="danger" full disabled title="Available in phase G">
          <ShieldAlert size={18} /> Delete account
        </Button>
        <p className="text-xs text-slate-400">Export and delete are coming in a later update.</p>
      </Card>

      <Button
        variant="ghost"
        full
        onClick={async () => {
          await signOut()
          navigate('/login')
        }}
      >
        <LogOut size={18} /> Sign out
      </Button>
    </div>
  )
}
