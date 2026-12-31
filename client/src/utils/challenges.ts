import type { Challenge, ChallengeMetric } from '../types'
import { formatNumber, formatShortDate } from './format'

export const METRICS: { value: ChallengeMetric; label: string; description: string }[] = [
  { value: 'gym_days', label: 'Days', description: 'Every day with a workout counts, at the gym or at home. Fair for everyone.' },
  { value: 'minutes', label: 'Minutes', description: 'All the time you spend in workouts.' },
  { value: 'volume', label: 'Kilos', description: 'Everything you lift: weight × reps, added up.' },
]

const UNITS: Record<ChallengeMetric, string> = { gym_days: 'workout days', minutes: 'min', volume: 'kg' }

/** "12 workout days", or "12 days" when space is short. */
export function formatAmount(metric: ChallengeMetric, n: number, short = false) {
  if (short) return `${formatCompact(n)} ${metric === 'gym_days' ? 'days' : UNITS[metric]}`
  return metric === 'gym_days' && n === 1 ? '1 workout day' : `${formatNumber(n, 0)} ${UNITS[metric]}`
}

/** 12,400 becomes "12.4k", rounded down so a goal never looks reached early. */
export const formatCompact = (n: number) => (n < 10_000 ? formatNumber(n, 0) : `${formatNumber(Math.floor(n / 100) / 10)}k`)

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

/** One line about where the user stands, to push them a little. */
export function standing(c: Challenge, userId: string) {
  const me = c.members.find((m) => m.userId === userId)!
  const others = c.members.filter((m) => m.userId !== userId)
  const ahead = others.filter((m) => m.progress > me.progress).at(-1) // members are sorted, best first
  const level = others.some((m) => m.progress === me.progress)
  if (hasEnded(c)) {
    if (me.progress >= c.target) return 'You reached the goal'
    return `You did ${formatAmount(c.metric, me.progress)}`
  }
  if (!others.length) return 'Just you so far. Invite a friend'
  if (ahead) return `${formatAmount(c.metric, ahead.progress - me.progress)} behind ${ahead.name}`
  if (me.progress === 0) return 'Nobody has started. Be the first'
  return level ? 'Tied for first place' : 'You’re in the lead'
}

/** How the goal is picked for what is not counted in days. */
export const GOAL_STEPS = {
  minutes: { unit: 'min', step: 10, max: 6000 },
  volume: { unit: 'kg', step: 1000, max: 500_000 },
}

/** Ready-made challenges to start from. */
export const IDEAS: { name: string; metric: ChallengeMetric; days: number; target: number }[] = [
  { name: 'Show up', metric: 'gym_days', days: 30, target: 12 },
  { name: 'Move 300', metric: 'minutes', days: 14, target: 300 },
  { name: 'Lift 10 tons', metric: 'volume', days: 7, target: 10_000 },
]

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
