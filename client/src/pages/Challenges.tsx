import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import MetricIcon from '../components/challenges/MetricIcon'
import RaceTrack from '../components/challenges/RaceTrack'
import { FormError } from '../components/FormBits'
import { PlusIcon, UsersIcon } from '../components/icons'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useUser } from '../hooks/useAuth'
import type { Challenge } from '../types'
import { formatAmount, formatCompact, hasEnded, IDEAS, standing, timeLeft } from '../utils/challenges'

function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const user = useUser()
  const me = challenge.members.find((m) => m.userId === user.id)!

  return (
    <Link to={`/challenges/${challenge.id}`} className={`page-hero ch-card metric-${challenge.metric}`}>
      <MetricIcon metric={challenge.metric} className="ch-mark" />
      <div className="ch-card-top">
        <div className="grow">
          <p className="label">{timeLeft(challenge)}</p>
          <h2>{challenge.name}</h2>
        </div>
        <p className="ch-score">
          <strong>{formatCompact(me.progress)}</strong> of {formatAmount(challenge.metric, challenge.target, true)}
        </p>
      </div>
      <RaceTrack challenge={challenge} userId={user.id} />
      <p className="ch-standing">{standing(challenge, user.id)}</p>
    </Link>
  )
}

export default function Challenges() {
  const navigate = useNavigate()
  const { data, error } = useApi(challengesApi.list)
  const [code, setCode] = useState('')
  const [joinError, setJoinError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const active = data?.filter((c) => !hasEnded(c)) ?? []
  const ended = data?.filter(hasEnded) ?? []

  // Opens the invite first, so it is clear what is being joined and shared.
  async function openInvite(e: FormEvent) {
    e.preventDefault()
    const clean = code.trim().toUpperCase()
    setBusy(true)
    setJoinError(null)
    try {
      await challengesApi.invite(clean)
      navigate(`/join/${encodeURIComponent(clean)}`)
    } catch (err) {
      setJoinError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <section className="stack library">
      <div className="spread">
        <div>
          <p className="label">Better together</p>
          <h1>Challenges</h1>
        </div>
        <Link to="/challenges/new" className="icon-btn lg" aria-label="Create a challenge">
          <PlusIcon />
        </Link>
      </div>

      {error && <p className="form-error">{error}</p>}
      {!data && !error && <Spinner />}

      {data?.length === 0 && (
        <div className="card empty ch-empty">
          <UsersIcon />
          <h3>Train with your friends</h3>
          <p>Pick a goal, send the invite, and see everyone’s progress as you finish your workouts.</p>
          <Link to="/challenges/new" className="btn">
            Create a challenge
          </Link>
        </div>
      )}

      {active.map((c) => (
        <ChallengeCard key={c.id} challenge={c} />
      ))}

      {data && (
        <>
          <h2 className="library-heading">Start a new one</h2>
          <div className="swipe">
            {IDEAS.map((idea) => (
              <Link
                key={idea.name}
                className="part-card idea"
                to={`/challenges/new?${new URLSearchParams({ name: idea.name, metric: idea.metric, days: String(idea.days), target: String(idea.target) })}`}
              >
                <span>
                  <strong>{idea.name}</strong>
                  <span className="small">
                    {formatAmount(idea.metric, idea.target)}
                    <br />
                    in {idea.days} days
                  </span>
                </span>
                <MetricIcon metric={idea.metric} className="part-icon" />
              </Link>
            ))}
          </div>
        </>
      )}

      <form className="card stack-sm" onSubmit={openInvite}>
        <h3>Got an invite?</h3>
        <FormError message={joinError} />
        <div className="row" style={{ flexWrap: 'nowrap' }}>
          <input
            className="input ch-code-input"
            aria-label="Invite code"
            placeholder="Enter the code"
            required
            maxLength={20}
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn" disabled={busy}>
            {busy ? 'Opening…' : 'Open'}
          </button>
        </div>
      </form>

      {ended.length > 0 && <h2 className="library-heading">Finished</h2>}
      {ended.map((c) => (
        <ChallengeCard key={c.id} challenge={c} />
      ))}
    </section>
  )
}
