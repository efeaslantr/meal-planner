import { Download, LogOut, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, PageTitle } from '../components/ui'
import type { Profile as ProfileT } from '../data/types'
import { useApp } from '../state/useApp'
import { ProfileForm, TargetSummary } from './Onboarding'

export function Profile() {
  const { profile, updateProfile, signOut } = useApp()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileT>(profile)
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile)
  const valid = draft.age >= 18 && draft.heightCm > 0 && draft.weightKg > 0

  return (
    <div className="space-y-4">
      <PageTitle title="Profile" subtitle="Your details and daily target" />

      <Card>
        <ProfileForm value={draft} onChange={setDraft} />
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">Daily target</h2>
        <TargetSummary profile={draft} />
      </Card>

      <Button full disabled={!dirty || !valid} onClick={() => updateProfile(draft)}>
        Save changes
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
        <p className="text-xs text-slate-400">Export and delete arrive with the real database.</p>
      </Card>

      <Button
        variant="ghost"
        full
        onClick={() => {
          signOut()
          navigate('/login')
        }}
      >
        <LogOut size={18} /> Sign out
      </Button>
    </div>
  )
}
