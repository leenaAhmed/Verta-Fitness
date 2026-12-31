import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { challengesApi } from '../api/endpoints'
import Avatar from '../components/challenges/Avatar'
import ProgressBar from '../components/challenges/ProgressBar'
import { CloseIcon, HeartIcon, ShareIcon, TrophyIcon } from '../components/icons'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { useUser } from '../hooks/useAuth'
import type { ChallengeMember } from '../types'
import { formatAmount, hasEnded, inviteText, rankOf, timeLeft } from '../utils/challenges'
import { ask, toast } from '../utils/dialogs'
import { shareText } from '../utils/share'

export default function ChallengeView() {
  const { id = '' } = useParams()
  const user = useUser()
  const navigate = useNavigate()
  const { data: challenge, setData, error, reload } = useApi(() => challengesApi.get(id), [id])
  const [cheering, setCheering] = useState<string | null>(null)

  // Friends' progress may have changed while the app was in the background.
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [reload])

  if (error && !challenge) return <p className="form-error">{error}</p>
  if (!challenge) return <Spinner />

  const isOwner = challenge.ownerId === user.id
  const ended = hasEnded(challenge)
  const me = challenge.members.find((m) => m.userId === user.id)!
  const reached = me.progress >= challenge.target
  const total = challenge.members.reduce((sum, m) => sum + m.progress, 0)

  async function invite() {
    const result = await shareText(challenge!.name, inviteText(challenge!))
    if (result === 'copied') toast('Invite copied. Paste it to your friends')
    if (result === 'failed') toast(`Share this code: ${challenge!.code}`)
  }

  async function cheer(member: ChallengeMember) {
    setCheering(member.userId)
    try {
      setData(await challengesApi.cheer(id, member.userId))
      toast(`You cheered ${member.name}`)
    } catch (err) {
      toast(errorMessage(err))
    } finally {
      setCheering(null)
    }
  }

  async function remove(member: ChallengeMember) {
    const choice = await ask({
      title: `Remove ${member.name}?`,
      message: 'They will no longer see this challenge. Their workouts are not affected.',
      actions: [{ value: 'remove', label: 'Remove', destructive: true }],
    })
    if (!choice) return
    try {
      await challengesApi.removeMember(id, member.userId)
      reload()
      toast(`${member.name} was removed`)
    } catch (err) {
      toast(errorMessage(err))
    }
  }

  async function leave() {
    const choice = await ask(
      isOwner
        ? {
            title: 'Delete this challenge?',
            message: 'It will be gone for everyone in it. Your workouts stay as they are.',
            actions: [{ value: 'yes', label: 'Delete challenge', destructive: true }],
            cancelLabel: 'Keep it',
          }
        : {
            title: 'Leave this challenge?',
            message: 'Your friends will no longer see your progress here. Your workouts stay as they are.',
            actions: [{ value: 'yes', label: 'Leave challenge', destructive: true }],
            cancelLabel: 'Stay',
          },
    )
    if (!choice) return
    try {
      if (isOwner) await challengesApi.remove(id)
      else await challengesApi.removeMember(id, user.id)
      navigate('/challenges', { replace: true })
      toast(isOwner ? 'Challenge deleted' : 'You left the challenge')
    } catch (err) {
      toast(errorMessage(err))
    }
  }

  return (
    <section className="stack">
      <Link to="/challenges" className="small">
        ← Challenges
      </Link>
      <div className="page-hero">
        <p className="label">{timeLeft(challenge)}</p>
        <h2>{challenge.name}</h2>
        <p className="page-hero-sub">{formatAmount(challenge.metric, challenge.target)} each</p>
        <p className="ch-total">
          <strong>{formatAmount(challenge.metric, total)}</strong> together so far
        </p>
      </div>

      {reached && (
        <div className="record">
          <TrophyIcon />
          <div className="grow">
            <strong>You reached the goal!</strong>
            <div className="muted small">{formatAmount(challenge.metric, me.progress)}. Amazing work.</div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">
          <h3>{ended ? 'Final results' : 'Leaderboard'}</h3>
          <p>
            {challenge.members.length} {challenge.members.length === 1 ? 'person' : 'people'}
          </p>
        </div>
        <ol className="ch-board">
          {challenge.members.map((m) => {
            const isMe = m.userId === user.id
            const rank = rankOf(challenge, m.progress)
            return (
              <li key={m.userId} className={isMe ? 'me' : undefined}>
                <span className={`ch-place${rank === 1 ? ' first' : ''}`}>{rank ?? '–'}</span>
                <Avatar name={m.name} id={m.userId} />
                <div className="grow">
                  <div className="ch-name">
                    <strong className="truncate">{isMe ? `${m.name} (you)` : m.name}</strong>
                    <span className="small">{formatAmount(challenge.metric, m.progress)}</span>
                  </div>
                  <ProgressBar value={m.progress} max={challenge.target} label={`${m.name}’s progress`} />
                  <p className="muted small">
                    {m.progress >= challenge.target
                      ? 'Goal reached'
                      : m.trainedToday && !ended
                        ? 'Trained today'
                        : `${formatAmount(challenge.metric, challenge.target - m.progress)} to go`}
                    {m.cheers > 0 && ` · ${m.cheers} ${m.cheers === 1 ? 'cheer' : 'cheers'}`}
                  </p>
                </div>
                {!isMe && !ended && (
                  <button
                    type="button"
                    className={`icon-btn ch-cheer${m.cheeredByMe ? ' on' : ''}`}
                    aria-label={m.cheeredByMe ? `You cheered ${m.name} today` : `Cheer ${m.name}`}
                    disabled={m.cheeredByMe || cheering !== null}
                    onClick={() => cheer(m)}
                  >
                    <HeartIcon />
                  </button>
                )}
                {!isMe && isOwner && (
                  <button
                    type="button"
                    className="icon-btn ch-remove"
                    aria-label={`Remove ${m.name}`}
                    onClick={() => remove(m)}
                  >
                    <CloseIcon />
                  </button>
                )}
              </li>
            )
          })}
        </ol>
      </div>

      {!ended && (
        <div className="card stack-sm ch-invite">
          <h3>Invite friends</h3>
          <p className="muted small">Send the link, or let them enter this code in Challenges.</p>
          <p className="ch-code">{challenge.code}</p>
          <button type="button" className="btn btn-block" onClick={invite}>
            Send invite <ShareIcon width={18} height={18} />
          </button>
        </div>
      )}

      <p className="muted small">People here see your name and your progress in this challenge. Nothing else.</p>
      {!ended && (
        <p className="muted small">
          Want to know when friends cheer you? <Link to="/profile">Turn on notifications in Profile</Link>
        </p>
      )}
      <button type="button" className="btn btn-danger" onClick={leave}>
        {isOwner ? 'Delete challenge' : 'Leave challenge'}
      </button>
    </section>
  )
}
