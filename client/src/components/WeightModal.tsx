import { useState } from 'react'
import { errorMessage } from '../api/client'
import { profileApi } from '../api/endpoints'
import { useAuth, useUser } from '../hooks/useAuth'
import { toast } from '../utils/dialogs'
import { WeightRuler } from './BodyRulers'
import { FormError } from './FormBits'
import Modal from './Modal'

interface Props {
  open: boolean
  onClose: () => void
  onLogged?: () => void
}

/** Logs today's weight. It becomes the current weight and a point in the history. */
export default function WeightModal({ open, onClose, onLogged }: Props) {
  return (
    <Modal open={open} onClose={onClose} title="Your weight today">
      <WeightForm
        onSaved={() => {
          onClose()
          onLogged?.()
        }}
      />
    </Modal>
  )
}

function WeightForm({ onSaved }: { onSaved: () => void }) {
  const user = useUser()
  const { setUser } = useAuth()
  const [weight, setWeight] = useState(user.weightKg ?? 70)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      setUser(await profileApi.logWeight(weight))
      toast('Weight saved')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      <WeightRuler value={weight} onChange={setWeight} />
      <FormError message={error} />
      <button type="button" className="btn btn-block" disabled={busy} onClick={save}>
        {busy ? 'Saving…' : 'Save'}
      </button>
    </div>
  )
}
