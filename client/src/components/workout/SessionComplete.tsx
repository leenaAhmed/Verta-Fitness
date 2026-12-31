import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { workoutsApi } from '../../api/endpoints'
import { useApi } from '../../hooks/useApi'
import type { FinishedWorkout } from '../../types'
import { formatNumber, formatSet, localDayKey } from '../../utils/format'
import BodyMap from '../BodyMap'
import CountUp from '../CountUp'
import YearHeatmap from '../charts/YearHeatmap'
import { ClockIcon, FlameIcon, LayersIcon, RepeatIcon, ShareIcon, TrophyIcon } from '../icons'
import Confetti from './Confetti'
import ShareCardModal from './ShareCardModal'

const monthDay = (iso: string) => new Date(iso).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
const weekdayDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

function durationText(w: FinishedWorkout) {
  const s = Math.max(0, Math.round((Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 1000))
  return { min: Math.floor(s / 60), sec: s % 60 }
}

/** After finishing: first the year of workout days with today lit up, then the session summary. */
export default function SessionComplete({ workout }: { workout: FinishedWorkout }) {
  const [step, setStep] = useState<'days' | 'summary'>('days')
  return step === 'days' ? (
    <GymDays workout={workout} onContinue={() => setStep('summary')} />
  ) : (
    <Summary workout={workout} />
  )
}

function GymDays({ workout, onContinue }: { workout: FinishedWorkout; onContinue: () => void }) {
  const year = new Date(workout.finishedAt).getFullYear()
  const { data } = useApi(() => workoutsApi.days(year), [year])
  const today = localDayKey(workout.finishedAt)
  const days = new Set((data ?? []).filter((t) => new Date(t).getFullYear() === year).map((t) => localDayKey(t)))
  days.add(today)

  return (
    <div className="complete-page">
      <Confetti />
      <div className="card complete-card stack">
        <p className="label">Session done · {monthDay(workout.finishedAt)}</p>
        <h1>Today’s square lights up</h1>
        <YearHeatmap year={year} days={days} highlight={today} />
        <p className="gym-days">
          <strong>{data ? days.size : '…'}</strong> workout {days.size === 1 ? 'day' : 'days'} in {year}
        </p>
        <button type="button" className="btn btn-block" onClick={onContinue} autoFocus>
          Continue
        </button>
      </div>
    </div>
  )
}

function Summary({ workout }: { workout: FinishedWorkout }) {
  const navigate = useNavigate()
  const [sharing, setSharing] = useState(false)
  // Without weights there is no volume to show off, so the reps lead.
  const weighted = workout.volumeKg > 0
  const { min, sec } = durationText(workout)
  const record = workout.records[0]

  return (
    <div className="complete-page">
      <div className="spread">
        <p className="label" style={{ color: 'var(--accent)' }}>
          Session complete
        </p>
        <Link to="/" className="btn btn-secondary btn-sm">
          Close
        </Link>
      </div>

      <div className="card stack" style={{ marginTop: 14 }}>
        <p className="label">
          {workout.dayName} · {weekdayDate(workout.finishedAt)}
        </p>
        <BodyMap primary={workout.muscles.primary} secondary={workout.muscles.secondary} />
        {record && (
          <div className="record">
            <TrophyIcon />
            <div className="grow">
              <span className="label" style={{ color: 'var(--accent)' }}>
                New record{workout.records.length > 1 ? `s (${workout.records.length})` : ''}
              </span>
              <strong className="capitalize truncate" style={{ display: 'block' }}>
                {record.name}
              </strong>
              <span className="muted small">
                Your previous record was {formatSet(record.previous)}
              </span>
            </div>
            <strong className="record-kg">
              {record.weightKg > 0 ? `${formatNumber(record.weightKg)} kg` : `${record.reps} reps`}
            </strong>
          </div>
        )}
      </div>

      <div className="hero">
        <span className="hero-num">
          <CountUp value={weighted ? workout.volumeKg : workout.reps} format={(n) => formatNumber(n, 0)} />
        </span>
        <span className="label">
          {weighted ? 'Volume' : 'Reps'}
          <br />
          {weighted ? 'kg' : 'in total'}
        </span>
      </div>

      <div className="tiles">
        <div className="card tile icon-tile">
          <ClockIcon />
          <span className="label">Duration</span>
          <span className="value">
            {min}
            <small>min</small> {sec}
            <small>s</small>
          </span>
        </div>
        <div className="card tile icon-tile">
          <LayersIcon />
          <span className="label">Sets</span>
          <span className="value">
            <CountUp value={workout.setCount} />
          </span>
        </div>
        <div className="card tile icon-tile">
          <RepeatIcon />
          <span className="label">{weighted ? 'Reps' : 'Exercises'}</span>
          <span className="value">
            <CountUp value={weighted ? workout.reps : workout.exerciseIds.length} />
          </span>
        </div>
        <div className="card tile icon-tile">
          <FlameIcon />
          <span className="label">Kcal (est.)</span>
          <span className="value">
            <CountUp value={workout.kcal} />
          </span>
        </div>
      </div>

      <div className="stack-sm" style={{ marginTop: 20 }}>
        <button type="button" className="btn btn-block" onClick={() => setSharing(true)}>
          Share my workout <ShareIcon width={18} height={18} />
        </button>
        <button type="button" className="btn btn-secondary btn-block" onClick={() => navigate('/')}>
          Done
        </button>
      </div>

      <ShareCardModal workout={sharing ? workout : null} onClose={() => setSharing(false)} />
    </div>
  )
}
