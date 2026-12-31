import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { profileApi } from '../api/endpoints'
import { useAuth, useUser } from '../hooks/useAuth'
import type { ProfileInput } from '../types'
import { toast } from '../utils/dialogs'
import { GENDERS, GOALS } from '../utils/format'
import { HeightRuler } from './BodyRulers'
import { ChoiceGroup, FormError } from './FormBits'
import Modal from './Modal'

export type ProfileField = 'name' | 'gender' | 'heightCm' | 'goal'

const TITLES: Record<ProfileField, string> = {
  name: 'Your name',
  gender: 'Gender',
  heightCm: 'Your height',
  goal: 'Main goal',
}

/** Edits one thing about the user at a time. */
export default function ProfileEditor({ field, onClose }: { field: ProfileField | null; onClose: () => void }) {
  return (
    <Modal open={field !== null} onClose={onClose} title={field && TITLES[field]}>
      {field && <Editor field={field} onSaved={onClose} />}
    </Modal>
  )
}

function Editor({ field, onSaved }: { field: ProfileField; onSaved: () => void }) {
  const user = useUser()
  const { setUser } = useAuth()
  // Everything here was filled in during onboarding, which comes before this page.
  const [draft, setDraft] = useState<ProfileInput>({
    name: user.name,
    gender: user.gender!,
    heightCm: user.heightCm!,
    weightKg: user.weightKg!,
    goal: user.goal!,
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const set = (patch: Partial<ProfileInput>) => setDraft((d) => ({ ...d, ...patch }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setUser(await profileApi.update(draft))
      toast('Profile updated')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {field === 'name' && (
        <label className="field">
          <span>Name</span>
          <input
            className="input"
            required
            maxLength={80}
            autoComplete="name"
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </label>
      )}
      {field === 'gender' && (
        <ChoiceGroup label="Gender" value={draft.gender} options={GENDERS} onChange={(gender) => set({ gender })} />
      )}
      {field === 'heightCm' && <HeightRuler value={draft.heightCm} onChange={(heightCm) => set({ heightCm })} />}
      {field === 'goal' && (
        <ChoiceGroup label="Main goal" value={draft.goal} options={GOALS} onChange={(goal) => set({ goal })} />
      )}
      <FormError message={error} />
      <button className="btn btn-block" disabled={busy}>
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
