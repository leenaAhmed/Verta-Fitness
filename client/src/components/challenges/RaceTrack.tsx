import type { Challenge, ChallengeMember } from '../../types'
import { TrophyIcon } from '../icons'
import Avatar from './Avatar'

const RUNNERS = 4
/** In % of the track: where the goal is, and the least room between two runners. */
const FINISH = 86
const GAP = 11

const distance = (m: ChallengeMember, c: Challenge) => Math.min(1, m.progress / c.target) * FINISH

/** The user and the leaders, slowest first, with room between them. */
function runners(c: Challenge, userId: string) {
  const me = c.members.filter((m) => m.userId === userId)
  const others = c.members.filter((m) => m.userId !== userId).slice(0, RUNNERS - 1)
  const line = [...others, ...me].sort((a, b) => a.progress - b.progress)
  const placed: { member: ChallengeMember; at: number }[] = []
  for (const member of line) {
    placed.push({ member, at: Math.max(distance(member, c), placed.length ? placed.at(-1)!.at + GAP : 0) })
  }
  // Whoever was pushed past the finish moves back, and the ones behind make room.
  let limit = FINISH
  for (const p of placed.toReversed()) {
    p.at = Math.min(p.at, limit)
    limit = p.at - GAP
  }
  return placed
}

/** Everyone on their way to the goal. */
export default function RaceTrack({ challenge, userId }: { challenge: Challenge; userId: string }) {
  const line = runners(challenge, userId)
  const me = challenge.members.find((m) => m.userId === userId)!
  return (
    <div className="race" aria-hidden>
      <i className="race-lane" />
      <i className="race-done" style={{ width: `${distance(me, challenge)}%` }} />
      <TrophyIcon className="race-goal" />
      {line.map(({ member, at }, i) => (
        <span
          key={member.userId}
          className={`race-runner${member === me ? ' me' : ''}`}
          style={{ left: `${at}%`, animationDelay: `${i * 90}ms` }}
        >
          <Avatar name={member.name} id={member.userId} />
        </span>
      ))}
    </div>
  )
}
