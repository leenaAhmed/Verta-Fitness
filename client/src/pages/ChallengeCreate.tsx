import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import GoalPicker from '../components/challenges/GoalPicker'
import MetricIcon from '../components/challenges/MetricIcon'
import { FormError } from '../components/FormBits'
import { ChevronLeftIcon } from '../components/icons'
import type { ChallengeMetric } from '../types'
import { formatAmount, GOAL_STEPS, METRICS } from '../utils/challenges'
import { toast } from '../utils/dialogs'

const LENGTHS = [
  { value: 7, label: '1 week' },
  { value: 14, label: '2 weeks' },
  { value: 30, label: '30 days' },
]
const NAMES = ['No excuses', 'Beast mode', 'Stronger together', 'Last one standing']

/** A realistic goal per week, to start from. */
const WEEKLY: Record<ChallengeMetric, number> = { gym_days: 3, minutes: 150, volume: 10_000 }

function suggested(metric: ChallengeMetric, days: number) {
  const step = metric === 'gym_days' ? 1 : GOAL_STEPS[metric].step
  return Math.round((WEEKLY[metric] * days) / 7 / step) * step
}

function midnightToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

export default function ChallengeCreate() {
  const navigate = useNavigate()
  const [idea] = useSearchParams() // filled in when started from a suggestion
  const [name, setName] = useState(idea.get('name') ?? '')
  const [metric, setMetric] = useState(METRICS.find((m) => m.value === idea.get('metric'))?.value ?? 'gym_days')
  const [days, setDays] = useState(LENGTHS.find((l) => l.value === Number(idea.get('days')))?.value ?? 14)
  const [target, setTarget] = useState(Number(idea.get('target')) || suggested(metric, days))
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function change(nextMetric: ChallengeMetric, nextDays: number) {
    setMetric(nextMetric)
    setDays(nextDays)
    setTarget(suggested(nextMetric, nextDays))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const challenge = await challengesApi.create({ name, metric, target, days, startsAt: midnightToday() })
      navigate(`/challenges/${challenge.id}`, { replace: true })
      toast('Challenge created. Now invite your friends')
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form className="stack library new-challenge" onSubmit={submit}>
      <div className="library-title">
        <Link to="/challenges" className="icon-btn" aria-label="Back to challenges">
          <ChevronLeftIcon />
        </Link>
        <h1 className="ch-title">New challenge</h1>
      </div>

      <div className={`page-hero ch-card metric-${metric}`}>
        <MetricIcon key={metric} metric={metric} className="ch-mark" />
        <p className="label">{LENGTHS.find((l) => l.value === days)!.label}, starting today</p>
        <input
          className="ch-name-input"
          aria-label="Challenge name"
          required
          maxLength={60}
          placeholder="Give it a name"
          autoComplete="off"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <p className="ch-standing">{formatAmount(metric, target)} each</p>
      </div>
      <div className="swipe name-ideas">
        {NAMES.map((n) => (
          <button key={n} type="button" className="chip" aria-pressed={name === n} onClick={() => setName(n)}>
            {n}
          </button>
        ))}
      </div>

      <div className="stack-sm" role="group" aria-label="What counts">
        <h3>What counts?</h3>
        <div className="metric-tiles">
          {METRICS.map((m) => (
            <button key={m.value} type="button" aria-pressed={metric === m.value} onClick={() => change(m.value, days)}>
              <MetricIcon metric={m.value} />
              {m.label}
            </button>
          ))}
        </div>
        <p className="muted small">{METRICS.find((m) => m.value === metric)!.description}</p>
      </div>

      <div className="stack-sm">
        <h3>How long?</h3>
        <div className="segmented" role="group" aria-label="How long">
          {LENGTHS.map((l) => (
            <button key={l.value} type="button" aria-pressed={days === l.value} onClick={() => change(metric, l.value)}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="card stack-sm">
        <h3>Goal for each person</h3>
        <GoalPicker metric={metric} days={days} value={target} onChange={setTarget} />
      </div>

      <FormError message={error} />
      <button className="btn btn-block" disabled={busy || target < 1}>
        {busy ? 'Creating…' : 'Create challenge'}
      </button>
    </form>
  )
}
