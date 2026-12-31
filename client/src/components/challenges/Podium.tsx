import type { Challenge } from '../../types'
import { formatAmount, rankOf } from '../../utils/challenges'
import Avatar from './Avatar'

/** The top three. Shown once at least two people have started. */
export default function Podium({ challenge, userId }: { challenge: Challenge; userId: string }) {
  const top = challenge.members.filter((m) => m.progress > 0).slice(0, 3)
  if (top.length < 2) return null
  return (
    <ol className="podium">
      {top.map((m, i) => {
        const rank = rankOf(challenge, m.progress)
        return (
          <li key={m.userId} className={`spot-${i + 1}`}>
            <Avatar name={m.name} id={m.userId} />
            <strong className="truncate">{m.userId === userId ? 'You' : m.name}</strong>
            <span className="small">{formatAmount(challenge.metric, m.progress)}</span>
            <span className={`step rank-${rank}`}>{rank}</span>
          </li>
        )
      })}
    </ol>
  )
}
