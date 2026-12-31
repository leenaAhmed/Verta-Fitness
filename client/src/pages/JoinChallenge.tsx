import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import Brand from '../components/Brand'
import { FormError } from '../components/FormBits'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useAuth } from '../hooks/useAuth'
import { formatAmount, hasEnded, pendingInvite, timeLeft } from '../utils/challenges'
import { toast } from '../utils/dialogs'

/** Where an invite link leads. Works signed out too: the invite waits until there is an account. */
export default function JoinChallenge() {
  const { code = '' } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: invite, error } = useApi(() => challengesApi.invite(code), [code])
  const [joinError, setJoinError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const signedIn = Boolean(user)
  useEffect(() => {
    if (signedIn) pendingInvite.clear()
  }, [signedIn])

  async function join() {
    setBusy(true)
    setJoinError(null)
    try {
      const challenge = await challengesApi.join(code)
      navigate(`/challenges/${challenge.id}`, { replace: true })
      toast(`You’re in ${challenge.name}`)
    } catch (err) {
      setJoinError(errorMessage(err))
      setBusy(false)
    }
  }

  const ended = invite && hasEnded(invite)

  return (
    <div className="auth-page">
      <div className="card auth-card stack">
        <span className="brand">
          <Brand />
        </span>
        {error && (
          <>
            <FormError message={error} />
            <Link to="/" className="btn btn-secondary btn-block">
              Open Vertéa
            </Link>
          </>
        )}
        {(!invite || user === undefined) && !error && <Spinner />}
        {invite && user !== undefined && (
          <>
            <div className="ch-join">
              <p className="muted">{invite.ownerName} invited you to a challenge</p>
              <h1>{invite.name}</h1>
              <div className="tags">
                <span className="tag tag-accent">{formatAmount(invite.metric, invite.target)} each</span>
                <span className="tag">{timeLeft(invite)}</span>
                <span className="tag">
                  {invite.memberCount} {invite.memberCount === 1 ? 'person' : 'people'} in
                </span>
              </div>
            </div>
            <FormError message={joinError} />
            {ended ? (
              <Link to="/" className="btn btn-secondary btn-block">
                Open Vertéa
              </Link>
            ) : user ? (
              <>
                <button type="button" className="btn btn-block" disabled={busy} onClick={join}>
                  {busy ? 'Joining…' : 'Join challenge'}
                </button>
                <Link to="/challenges" className="btn btn-secondary btn-block">
                  Not now
                </Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-block" onClick={() => pendingInvite.set(code)}>
                  Create an account to join
                </Link>
                <Link to="/login" className="btn btn-secondary btn-block" onClick={() => pendingInvite.set(code)}>
                  I have an account
                </Link>
                <p className="muted small">
                  Vertéa already on your Home Screen? Open it and enter the code <strong>{code.toUpperCase()}</strong> in
                  Challenges.
                </p>
              </>
            )}
            {!ended && (
              <p className="muted small">People in it will see your name and your progress in this challenge.</p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
