import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import Avatar from '../components/challenges/Avatar'
import ProgressBar from '../components/challenges/ProgressBar'
import { FormError } from '../components/FormBits'
import { PlusIcon, UsersIcon } from '../components/icons'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useUser } from '../hooks/useAuth'
import type { Challenge } from '../types'
import { formatAmount, hasEnded, rankOf, timeLeft } from '../utils/challenges'

const AVATARS_SHOWN = 4

function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const user = useUser()
  const me = challenge.members.find((m) => m.userId === user.id)!
  const rank = rankOf(challenge, me.progress)
  const more = challenge.members.length - AVATARS_SHOWN

  return (
    <Link to={`/challenges/${challenge.id}`} className="card ch-card">
      <div className="spread">
        <h3>{challenge.name}</h3>
        <span className="tag tag-accent">{timeLeft(challenge)}</span>
      </div>
      <ProgressBar value={me.progress} max={challenge.target} label={`Your progress in ${challenge.name}`} />
      <div className="spread">
        <span className="small">
          <strong>{formatAmount(challenge.metric, me.progress)}</strong>
          <span className="muted"> of {formatAmount(challenge.metric, challenge.target)}</span>
        </span>
        <span className="avatars">
          {challenge.members.slice(0, AVATARS_SHOWN).map((m) => (
            <Avatar key={m.userId} name={m.name} id={m.userId} />
          ))}
          {more > 0 && <span className="muted small">+{more}</span>}
          {rank && challenge.members.length > 1 && <strong className="ch-rank">#{rank}</strong>}
        </span>
      </div>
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
    <section className="stack">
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

      {ended.length > 0 && <h3>Finished</h3>}
      {ended.map((c) => (
        <ChallengeCard key={c.id} challenge={c} />
      ))}
    </section>
  )
}
