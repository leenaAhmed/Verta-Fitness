import type { Challenge, ChallengeMetric } from '../types'
import { formatNumber, formatShortDate } from './format'

export const METRICS: { value: ChallengeMetric; label: string; description: string }[] = [
  { value: 'gym_days', label: 'Workout days', description: 'Fair for everyone: gym or home, any workout counts' },
  { value: 'minutes', label: 'Training time', description: 'Minutes spent in workouts' },
  { value: 'volume', label: 'Volume lifted', description: 'Total kg × reps' },
]

const UNITS: Record<ChallengeMetric, string> = { gym_days: 'workout days', minutes: 'min', volume: 'kg' }

export const formatAmount = (metric: ChallengeMetric, n: number) =>
  metric === 'gym_days' && n === 1 ? '1 workout day' : `${formatNumber(n, 0)} ${UNITS[metric]}`

type Period = Pick<Challenge, 'startsAt' | 'endsAt'>

export const hasEnded = (c: Period) => Date.parse(c.endsAt) <= Date.now()

export function timeLeft(c: Period) {
  if (hasEnded(c)) return `Ended ${formatShortDate(c.endsAt)}`
  const days = Math.ceil((Date.parse(c.endsAt) - Date.now()) / 86_400_000)
  return days === 1 ? 'Last day' : `${days} days left`
}

/** Shared by everyone with the same progress; null before the first workout. */
export function rankOf(c: Challenge, progress: number) {
  return progress > 0 ? 1 + c.members.filter((m) => m.progress > progress).length : null
}

export const inviteLink = (code: string) => `${location.origin}/join/${code}`

export const inviteText = (c: Challenge) =>
  `Join my Vertéa challenge “${c.name}”: ${formatAmount(c.metric, c.target)} by ${formatShortDate(c.endsAt)}.\n${inviteLink(c.code)}\nOr enter the code ${c.code} in the app.`

/*
 * An invite opened before signing in. It is kept until there is an account to
 * join with (signing up goes through a few screens first).
 */
const KEY = 'vertea.invite'

export const pendingInvite = {
  get() {
    try {
      return localStorage.getItem(KEY)
    } catch {
      return null
    }
  },
  set(code: string) {
    try {
      localStorage.setItem(KEY, code)
    } catch {
      // storage is blocked; the link can be opened again after signing in
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      // nothing was stored
    }
  },
}
