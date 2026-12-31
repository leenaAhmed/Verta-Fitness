import { Router } from 'express'
import { z } from 'zod'
import { HttpError, parse } from '../../lib/http.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { getExercise, needsNoEquipment } from '../exercises/exercises.data.js'
import { onWorkoutFinished } from '../notifications/events.js'
import { getProgram } from '../programs/programs.repository.js'
import { findUserById } from '../users/users.repository.js'
import {
  bestSet,
  durationMinutes,
  getWorkout,
  lastNotes,
  listSets,
  listWorkouts,
  recordWorkout,
  type SetInput,
  type Workout,
} from './workouts.repository.js'

const MAX_WORKOUT_MS = 6 * 60 * 60 * 1000 // longer workouts are capped to 6 hours
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000 // a workout must have started in the last week
const CLOCK_SKEW_MS = 2 * 60 * 1000

const setSchema = z.object({
  weightKg: z.number().min(0).max(1000),
  reps: z.number().int().min(1, 'Reps must be at least 1').max(1000),
})

const finishSchema = z.object({
  programId: z.string(),
  dayId: z.string(),
  startedAt: z.iso.datetime(),
  /** When the last set was done; defaults to now. */
  finishedAt: z.iso.datetime().optional(),
  exercises: z
    .array(
      z.object({
        exerciseId: z.string(),
        sets: z.array(setSchema).max(50),
        note: z.string().trim().max(500).optional(),
      }),
    )
    .max(30),
})

// Estimated energy use for resistance training (MET ≈ 5). Shown as "kcal (est.)".
const STRENGTH_MET = 5
const DEFAULT_WEIGHT_KG = 70

type ExerciseSet = SetInput & { exerciseId: string }

/** Totals, muscles and personal records of a finished workout. */
function summarize(workout: Workout, sets: ExerciseSet[], previousSets: ExerciseSet[], bodyWeightKg?: number | null) {
  const records = workout.exerciseIds
    .map((id) => {
      const now = bestSet(sets.filter((s) => s.exerciseId === id))
      const before = bestSet(previousSets.filter((s) => s.exerciseId === id))
      if (!now || !before) return null
      // Without weights, more reps is the record.
      const moreReps = now.weightKg === 0 && before.weightKg === 0 && now.reps > before.reps
      if (now.weightKg <= before.weightKg && !moreReps) return null
      return {
        exerciseId: id,
        name: getExercise(id)?.name ?? id,
        weightKg: now.weightKg,
        reps: now.reps,
        previous: { weightKg: before.weightKg, reps: before.reps },
      }
    })
    .filter((r) => r !== null)
    .sort((a, b) => b.weightKg - b.previous.weightKg - (a.weightKg - a.previous.weightKg))
  const hours = (Date.parse(workout.finishedAt) - Date.parse(workout.startedAt)) / 3_600_000
  const trained = workout.exerciseIds.map((id) => getExercise(id)).filter((e) => e !== null)

  return {
    ...workout,
    durationMin: durationMinutes(workout),
    setCount: sets.length,
    reps: sets.reduce((sum, s) => sum + s.reps, 0),
    volumeKg: Math.round(sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0)),
    kcal: Math.round(STRENGTH_MET * (bodyWeightKg ?? DEFAULT_WEIGHT_KG) * hours),
    records,
    noEquipment: trained.length > 0 && trained.every(needsNoEquipment),
    muscles: {
      primary: [...new Set(trained.map((e) => e.target))],
      secondary: [...new Set(trained.flatMap((e) => e.secondaryMuscles))],
    },
  }
}

const router = Router()
router.use(requireAuth)

/** Finish times of the user's workouts in a year (±1 day, so the client can use its own time zone). */
router.get('/days', async (req, res) => {
  const { year } = parse(z.object({ year: z.coerce.number().int().min(2000).max(2100) }), req.query)
  const from = Date.UTC(year, 0, 1) - 86_400_000
  const to = Date.UTC(year + 1, 0, 1) + 86_400_000
  const workouts = await listWorkouts(currentUserId(req))
  res.json(
    workouts
      .map((w) => w.finishedAt)
      .filter((t) => {
        const ms = Date.parse(t)
        return ms >= from && ms < to
      }),
  )
})

router.get('/', async (req, res) => {
  const { limit } = parse(
    z.object({ limit: z.coerce.number().int().min(1).max(100).default(20) }),
    req.query,
  )
  const workouts = await listWorkouts(currentUserId(req), limit)
  res.json(workouts.map((w) => ({ ...w, durationMin: durationMinutes(w) })))
})

/**
 * For each exercise: the sets from the last workout that included it, and the
 * best set ever. Used to prefill workout mode ("PREV" and "Best").
 */
router.get('/history', async (req, res) => {
  const { exerciseIds } = parse(
    z.object({ exerciseIds: z.string().max(2000).default('') }),
    req.query,
  )
  const ids = [...new Set(exerciseIds.split(',').filter(Boolean))].slice(0, 50)
  const userId = currentUserId(req)
  const [sets, notes] = await Promise.all([listSets(userId, ids), lastNotes(userId, ids)])

  const history: Record<string, unknown> = {}
  for (const id of ids) {
    const mine = sets.filter((s) => s.exerciseId === id)
    const lastWorkoutId = mine.at(-1)?.workoutId
    const last = mine.filter((s) => s.workoutId === lastWorkoutId)
    const best = bestSet(mine)
    history[id] = {
      last: last.length
        ? { date: last[0].performedAt, sets: last.map((s) => ({ weightKg: s.weightKg, reps: s.reps })) }
        : null,
      best: best ? { weightKg: best.weightKg, reps: best.reps, date: best.performedAt } : null,
      lastNote: notes.get(id) ?? null,
    }
  }
  res.json(history)
})

/** Saves a finished workout from workout mode. */
router.post('/', async (req, res) => {
  const userId = currentUserId(req)
  const input = parse(finishSchema, req.body)

  const program = await getProgram(userId, input.programId)
  const day = program?.days.find((d) => d.id === input.dayId)
  if (!program || !day) throw new HttpError(404, 'Program day not found')

  const nowMs = Date.now()
  const finishedMs = Math.min(input.finishedAt ? Date.parse(input.finishedAt) : nowMs, nowMs)
  let startedMs = Date.parse(input.startedAt)
  if (startedMs > nowMs + CLOCK_SKEW_MS || startedMs < nowMs - MAX_AGE_MS || finishedMs < startedMs) {
    throw new HttpError(400, 'Workout times are not valid')
  }
  startedMs = Math.max(startedMs, finishedMs - MAX_WORKOUT_MS)

  // Keep only exercises from this day that have at least one set, in order.
  // One that is in the day twice is saved once, with the sets of both.
  const dayExerciseIds = new Set(day.exercises.map((e) => e.exerciseId))
  const byId = new Map<string, (typeof input.exercises)[number]>()
  for (const e of input.exercises) {
    if (!dayExerciseIds.has(e.exerciseId) || !e.sets.length) continue
    const same = byId.get(e.exerciseId)
    byId.set(e.exerciseId, {
      ...e,
      sets: [...(same?.sets ?? []), ...e.sets],
      note: [same?.note, e.note].filter(Boolean).join('\n') || undefined,
    })
  }
  const exercises = [...byId.values()]
  if (!exercises.length) throw new HttpError(400, 'Log at least one set')

  const [previousSets, user, [previous]] = await Promise.all([
    listSets(
      userId,
      exercises.map((e) => e.exerciseId),
    ),
    findUserById(userId),
    listWorkouts(userId, 1),
  ])
  const workout = await recordWorkout(
    userId,
    {
      programId: program.id,
      programName: program.name,
      dayName: day.name,
      startedAt: new Date(startedMs).toISOString(),
      finishedAt: new Date(finishedMs).toISOString(),
    },
    exercises,
  )
  const sets = exercises.flatMap((e) => e.sets.map((s) => ({ ...s, exerciseId: e.exerciseId })))
  if (user) await onWorkoutFinished(user, workout.finishedAt, previous?.finishedAt)
  res.status(201).json(summarize(workout, sets, previousSets, user?.weightKg))
})

/** The same summary for a workout finished earlier. */
router.get('/:id', async (req, res) => {
  const userId = currentUserId(req)
  const workout = await getWorkout(userId, req.params.id)
  if (!workout) throw new HttpError(404, 'Workout not found')
  const [sets, user] = await Promise.all([listSets(userId, workout.exerciseIds), findUserById(userId)])
  res.json(
    summarize(
      workout,
      sets.filter((s) => s.workoutId === workout.id),
      sets.filter((s) => s.workoutId !== workout.id && s.performedAt < workout.finishedAt),
      user?.weightKg,
    ),
  )
})

export default router
