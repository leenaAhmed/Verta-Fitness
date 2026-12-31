import { randomUUID } from 'node:crypto'
import type { InStatement, InValue } from '@libsql/client'
import { db, first } from '../../lib/db.js'
import { HttpError } from '../../lib/http.js'
import { createProgram } from '../programs/programs.repository.js'
import { getTemplate } from '../programs/templates.js'
import { DEMO_PASSWORD_HASH, findUserById } from '../users/users.repository.js'
import { DEMO_TEMPLATE_ID, demoProfile, demoWeights, demoWorkouts } from './demo.data.js'

const DEMO_LIFETIME_MS = 24 * 60 * 60 * 1000
const MAX_DEMO_ACCOUNTS = 100
const ROWS_PER_INSERT = 100

/** Removes demo accounts older than a day, with everything they own. Real accounts never match. */
async function deleteOldDemos(nowMs: number) {
  const args = [DEMO_PASSWORD_HASH, new Date(nowMs - DEMO_LIFETIME_MS).toISOString()]
  const oldDemos = 'SELECT id FROM users WHERE password_hash = ? AND created_at < ?'
  const theirPrograms = `SELECT id FROM programs WHERE user_id IN (${oldDemos})`
  const theirChallenges = `SELECT id FROM challenges WHERE owner_id IN (${oldDemos})`
  const theirDays = `SELECT id FROM program_days WHERE program_id IN (${theirPrograms})`
  await db.batch(
    [
      `DELETE FROM challenge_cheers WHERE challenge_id IN (${theirChallenges})`,
      `DELETE FROM challenge_cheers WHERE from_id IN (${oldDemos})`,
      `DELETE FROM challenge_cheers WHERE to_id IN (${oldDemos})`,
      `DELETE FROM challenge_members WHERE challenge_id IN (${theirChallenges})`,
      `DELETE FROM challenge_members WHERE user_id IN (${oldDemos})`,
      `DELETE FROM challenges WHERE owner_id IN (${oldDemos})`,
      `DELETE FROM program_exercises WHERE day_id IN (${theirDays})`,
      `DELETE FROM program_days WHERE program_id IN (${theirPrograms})`,
      `DELETE FROM programs WHERE user_id IN (${oldDemos})`,
      `DELETE FROM workout_notes WHERE user_id IN (${oldDemos})`,
      `DELETE FROM workout_sets WHERE user_id IN (${oldDemos})`,
      `DELETE FROM workouts WHERE user_id IN (${oldDemos})`,
      `DELETE FROM weight_logs WHERE user_id IN (${oldDemos})`,
      `DELETE FROM push_subscriptions WHERE user_id IN (${oldDemos})`,
      `DELETE FROM notification_settings WHERE user_id IN (${oldDemos})`,
      `DELETE FROM users WHERE id IN (${oldDemos})`,
    ].map((sql) => ({ sql, args })),
    'write',
  )
}

/** Many rows per statement, because a hosted database is slow with a thousand small inserts. */
function insertRows(table: string, columns: string[], rows: InValue[][]): InStatement[] {
  const placeholders = `(${columns.map(() => '?').join(', ')})`
  const statements: InStatement[] = []
  for (let i = 0; i < rows.length; i += ROWS_PER_INSERT) {
    const chunk = rows.slice(i, i + ROWS_PER_INSERT)
    statements.push({
      sql: `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${chunk.map(() => placeholders).join(', ')}`,
      args: chunk.flat(),
    })
  }
  return statements
}

/** A new account with sample data. Every visitor gets their own, so they can change anything. */
export async function createDemoUser() {
  const nowMs = Date.now()
  await deleteOldDemos(nowMs)

  const count = await first(
    { sql: 'SELECT COUNT(*) AS n FROM users WHERE password_hash = ?', args: [DEMO_PASSWORD_HASH] },
    (r) => Number(r.n),
  )
  if (count !== null && count >= MAX_DEMO_ACCOUNTS) {
    throw new HttpError(503, 'The demo is busy right now. Please try again later.')
  }

  const userId = randomUUID()
  const weights = demoWeights(nowMs)
  const { name, gender, heightCm, weightKg, goal } = demoProfile
  await db.execute({
    sql: `INSERT INTO users (id, email, password_hash, name, gender, height_cm, weight_kg, goal, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      userId,
      `demo-${userId}@demo.invalid`,
      DEMO_PASSWORD_HASH,
      name,
      gender,
      heightCm,
      weightKg,
      goal,
      new Date(nowMs).toISOString(),
    ],
  })

  const template = getTemplate(DEMO_TEMPLATE_ID)!
  const program = await createProgram(userId, { ...template, templateId: template.id })
  const days = program.days.map((day) => ({ exerciseIds: day.exercises.map((e) => e.exerciseId) }))
  const workouts = demoWorkouts(days, nowMs).map((workout) => ({ id: randomUUID(), ...workout }))

  await db.batch(
    [
      ...insertRows(
        'weight_logs',
        ['user_id', 'weight_kg', 'logged_at'],
        weights.map((w) => [userId, w.weightKg, w.loggedAt]),
      ),
      ...insertRows(
        'workouts',
        ['id', 'user_id', 'program_id', 'program_name', 'day_name', 'started_at', 'finished_at', 'exercise_ids'],
        workouts.map((w) => [
          w.id,
          userId,
          program.id,
          program.name,
          program.days[w.dayIndex].name,
          w.startedAt,
          w.finishedAt,
          JSON.stringify(days[w.dayIndex].exerciseIds),
        ]),
      ),
      ...insertRows(
        'workout_sets',
        ['workout_id', 'user_id', 'exercise_id', 'position', 'weight_kg', 'reps', 'performed_at'],
        workouts.flatMap((w) =>
          w.sets.map((s) => [w.id, userId, s.exerciseId, s.position, s.weightKg, s.reps, w.finishedAt]),
        ),
      ),
    ],
    'write',
  )
  return (await findUserById(userId))!
}
