import { Download, LogOut, ShieldAlert } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field, Input, PageTitle } from '../components/ui'
import { downloadJson } from '../lib/accountRepo'
import { todayKey } from '../lib/date'
import { LegalLinks } from './Legal'
import type { Profile as ProfileT } from '../data/types'
import { useApp } from '../state/useApp'
import { isProfileValid } from '../lib/profile'
import { ProfileForm, TargetSummary } from './Onboarding'

export function Profile() {
  const { profile, saveProfile, signOut, email, guest, demo, exportData, deleteAccount } = useApp()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<ProfileT>(profile)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [dataMsg, setDataMsg] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile)

  async function save() {
    setBusy(true)
    setMsg(null)
    const res = await saveProfile(draft, false)
    setBusy(false)
    setMsg(res.ok ? { ok: true, text: 'Saved. Your new target applies from today.' } : { ok: false, text: res.message })
  }

  async function onExport() {
    setBusy(true)
    setDataMsg(null)
    try {
      downloadJson(`meal-planner-export-${todayKey()}.json`, await exportData())
    } catch (e) {
      setDataMsg(e instanceof Error ? e.message : 'Could not export. Please try again.')
    }
    setBusy(false)
  }

  async function onDelete() {
    setBusy(true)
    setDataMsg(null)
    const res = await deleteAccount()
    setBusy(false)
    if (res.ok) navigate('/login', { replace: true })
    else setDataMsg(res.message)
  }

  return (
    <div className="space-y-4">
      <PageTitle title="Profile" subtitle={demo ? 'Demo mode' : guest ? 'Guest account' : (email ?? undefined)} />
      {guest && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">
          You are using a guest account. If you sign out or clear this browser&apos;s data, you can&apos;t get back into it.
        </p>
      )}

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
        <Button variant="secondary" full disabled={busy} onClick={onExport}>
          <Download size={18} /> Export my data
        </Button>
        {!deleting ? (
          <Button variant="danger" full disabled={busy} onClick={() => setDeleting(true)}>
            <ShieldAlert size={18} /> Delete account
          </Button>
        ) : (
          <div className="space-y-3 rounded-xl bg-rose-50 p-3 ring-1 ring-rose-200">
            <p className="text-sm text-rose-800">
              This permanently deletes your account, profile, custom foods, recipes and meal plan. It cannot be undone. Export your data first if you
              want a copy.
            </p>
            <Field label='Type DELETE to confirm'>
              <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" aria-label="Type DELETE to confirm" />
            </Field>
            <div className="flex gap-2">
              <Button variant="secondary" full disabled={busy} onClick={() => {
                  setDeleting(false)
                  setConfirmText('')
                }}>
                Cancel
              </Button>
              <Button variant="danger" full disabled={busy || confirmText !== 'DELETE'} onClick={onDelete}>
                {busy ? 'Deleting…' : 'Delete forever'}
              </Button>
            </div>
          </div>
        )}
        {dataMsg && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-rose-200">{dataMsg}</p>}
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
      <LegalLinks />
    </div>
  )
}
