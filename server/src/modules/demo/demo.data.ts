import type { ProfileInput } from '../users/users.repository.js'

const DAY_MS = 24 * 60 * 60 * 1000
const WEEKS_OF_HISTORY = 20

export const DEMO_TEMPLATE_ID = 'muscle-ppl'

export const demoProfile: ProfileInput = {
  name: 'Nour',
  gender: 'female',
  heightCm: 166,
  weightKg: 61.5,
  goal: 'build_muscle',
}

const START_WEIGHT_KG = 58

/** Working weight in kg: [20 weeks ago, now]. Exercises that are not listed use body weight. */
const lifts: Record<string, [start: number, now: number]> = {
  '0025': [25, 42.5], // bench press
  '0314': [8, 14],
  '0405': [6, 12],
  '0334': [4, 7],
  '0241': [10, 20],
  '0027': [25, 42.5], // bent over row
  '0861': [25, 42.5],
  '0378': [4, 8],
  '0294': [6, 10],
  '0313': [6, 10],
  '0043': [30, 57.5], // full squat
  '0085': [30, 55],
  '0739': [50, 110],
  '0599': [15, 30],
  '0585': [15, 32.5],
  '0594': [20, 40],
}

const toPlates = (kg: number) => Math.round(kg / 0.5) * 0.5

export interface DemoWorkout {
  dayIndex: number
  startedAt: string
  finishedAt: string
  sets: { exerciseId: string; position: number; weightKg: number; reps: number }[]
}

/**
 * Workouts on Mondays, Wednesdays and Fridays up to yesterday, getting slowly heavier.
 * A few are missed, like in real life, but never a whole week.
 */
export function demoWorkouts(days: { exerciseIds: string[] }[], nowMs: number): DemoWorkout[] {
  const today = Math.floor(nowMs / DAY_MS) * DAY_MS
  const workouts: DemoWorkout[] = []

  for (let daysAgo = WEEKS_OF_HISTORY * 7; daysAgo >= 1; daysAgo--) {
    const date = today - daysAgo * DAY_MS
    const isTrainingDay = [1, 3, 5].includes(new Date(date).getUTCDay())
    const isMissed = daysAgo > 14 && daysAgo % 11 === 0
    if (!isTrainingDay || isMissed) continue

    const count = workouts.length
    const dayIndex = count % days.length
    const progress = 1 - daysAgo / (WEEKS_OF_HISTORY * 7)
    const startedMs = date + (16 * 60 + (count % 4) * 10) * 60_000
    const minutes = 48 + ((count * 7) % 19)

    workouts.push({
      dayIndex,
      startedAt: new Date(startedMs).toISOString(),
      finishedAt: new Date(startedMs + minutes * 60_000).toISOString(),
      sets: days[dayIndex].exerciseIds.flatMap((exerciseId) => {
        const lift = lifts[exerciseId]
        const weightKg = lift ? toPlates(lift[0] + (lift[1] - lift[0]) * progress) : 0
        const firstReps = lift ? 10 + (count % 3) : 4 + Math.round(progress * 5)
        return [0, 1, 2].map((i) => ({ exerciseId, position: i + 1, weightKg, reps: firstReps - i }))
      }),
    })
  }
  return workouts
}

/** One weigh-in every week, ending at the profile's weight. */
export function demoWeights(nowMs: number) {
  return Array.from({ length: WEEKS_OF_HISTORY + 1 }, (_, week) => {
    const progress = week / WEEKS_OF_HISTORY
    const wobble = week === 0 || week === WEEKS_OF_HISTORY ? 0 : [0.2, -0.3, 0.1][week % 3]
    const weightKg = START_WEIGHT_KG + (demoProfile.weightKg - START_WEIGHT_KG) * progress + wobble
    return {
      weightKg: Math.round(weightKg * 10) / 10,
      loggedAt: new Date(nowMs - (WEEKS_OF_HISTORY - week) * 7 * DAY_MS - 60_000).toISOString(),
    }
  })
}
