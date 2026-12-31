import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import { ChoiceGroup, FormError, NumberField } from '../components/FormBits'
import type { ChallengeMetric } from '../types'
import { METRICS } from '../utils/challenges'
import { toast } from '../utils/dialogs'

const LENGTHS = [
  { value: '7', label: '1 week' },
  { value: '14', label: '2 weeks' },
  { value: '30', label: '30 days' },
]

/** A realistic goal per week, to start from. */
const WEEKLY: Record<ChallengeMetric, number> = { gym_days: 3, minutes: 150, volume: 10_000 }
const FIELDS: Record<ChallengeMetric, { unit: string; max: number }> = {
  gym_days: { unit: 'days', max: 90 },
  minutes: { unit: 'min', max: 100_000 },
  volume: { unit: 'kg', max: 10_000_000 },
}

const suggested = (metric: ChallengeMetric, days: string) => String(Math.round((WEEKLY[metric] * Number(days)) / 7))

function midnightToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export default function ChallengeCreate() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [metric, setMetric] = useState<ChallengeMetric>('gym_days')
  const [days, setDays] = useState('14')
  /** Null until edited, so the suggestion follows the other choices. */
  const [ownTarget, setOwnTarget] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const challenge = await challengesApi.create({
        name,
        metric,
        target: Number(ownTarget ?? suggested(metric, days)),
        days: Number(days),
        startsAt: midnightToday(),
      })
      navigate(`/challenges/${challenge.id}`, { replace: true })
      toast('Challenge created. Now invite your friends')
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div>
        <Link to="/challenges" className="small">
          ← Challenges
        </Link>
        <h2 style={{ marginTop: 4 }}>New challenge</h2>
      </div>
      <FormError message={error} />
      <div className="card stack">
        <label className="field">
          <span>Challenge name</span>
          <input
            className="input"
            required
            maxLength={60}
            placeholder="e.g. No excuses January"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <ChoiceGroup
          label="What counts"
          value={metric}
          options={METRICS}
          onChange={(m) => {
            setMetric(m)
            setOwnTarget(null)
          }}
        />
        <ChoiceGroup label="How long" value={days} options={LENGTHS} onChange={setDays} />
        <NumberField
          label="Goal for each person"
          unit={FIELDS[metric].unit}
          value={ownTarget ?? suggested(metric, days)}
          onChange={setOwnTarget}
          min={1}
          max={metric === 'gym_days' ? Number(days) : FIELDS[metric].max}
          step={1}
          hint="Starts today. Workouts you finish count by themselves."
        />
      </div>
      <button className="btn btn-block" disabled={busy}>
        {busy ? 'Creating…' : 'Create challenge'}
      </button>
    </form>
  )
}
