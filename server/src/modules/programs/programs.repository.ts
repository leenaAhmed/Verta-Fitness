import { randomUUID } from 'node:crypto'
import type { InStatement } from '@libsql/client'
import { all, db, now } from '../../lib/db.js'
import { getExercise, toSummary } from '../exercises/exercises.data.js'
import type { Goal } from '../users/users.repository.js'

export interface ProgramInput {
  name: string
  description: string
  goal?: Goal | null
  templateId?: string | null
  days: { name: string; exercises: { exerciseId: string; notes: string }[] }[]
}

function insertDays(programId: string, days: ProgramInput['days']): InStatement[] {
  return days.flatMap((day, dayIndex) => {
    const dayId = randomUUID()
    return [
      {
        sql: 'INSERT INTO program_days (id, program_id, position, name) VALUES (?, ?, ?, ?)',
        args: [dayId, programId, dayIndex, day.name],
      },
      ...day.exercises.map((e, i) => ({
        sql: `INSERT INTO program_exercises (id, day_id, position, exercise_id, notes)
              VALUES (?, ?, ?, ?, ?)`,
        args: [randomUUID(), dayId, i, e.exerciseId, e.notes],
      })),
    ]
  })
}

function deleteDays(programId: string): InStatement[] {
  return [
    {
      sql: `DELETE FROM program_exercises
            WHERE day_id IN (SELECT id FROM program_days WHERE program_id = ?)`,
      args: [programId],
    },
    { sql: 'DELETE FROM program_days WHERE program_id = ?', args: [programId] },
  ]
}

/** Programs matching a condition on `programs p`, with their days and exercises. Newest first. */
async function loadPrograms(where: string, args: string[]) {
  // Always three queries, however many programs there are: a hosted database is a round trip away.
  const [programs, days, items] = await Promise.all([
    all({ sql: `SELECT p.* FROM programs p WHERE ${where} ORDER BY p.updated_at DESC`, args }, (r) => ({
      id: String(r.id),
      name: String(r.name),
      description: String(r.description),
      goal: (r.goal as Goal | null) ?? null,
      templateId: (r.template_id as string | null) ?? null,
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    })),
    all(
      {
        sql: `SELECT d.id, d.name, d.program_id FROM program_days d
              JOIN programs p ON p.id = d.program_id
              WHERE ${where} ORDER BY d.position`,
        args,
      },
      (r) => ({ id: String(r.id), name: String(r.name), programId: String(r.program_id) }),
    ),
    all(
      {
        sql: `SELECT e.id, e.day_id, e.exercise_id, e.notes FROM program_exercises e
              JOIN program_days d ON d.id = e.day_id
              JOIN programs p ON p.id = d.program_id
              WHERE ${where} ORDER BY e.position`,
        args,
      },
      (r) => ({
        id: String(r.id),
        dayId: String(r.day_id),
        exerciseId: String(r.exercise_id),
        notes: String(r.notes),
      }),
    ),
  ])

  return programs.map((program) => ({
    ...program,
    days: days
      .filter((day) => day.programId === program.id)
      .map(({ programId: _programId, ...day }) => ({
        ...day,
        exercises: items
          .filter((item) => item.dayId === day.id)
          .map(({ dayId: _dayId, ...item }) => {
            const exercise = getExercise(item.exerciseId)
            return { ...item, exercise: exercise ? toSummary(exercise) : null }
          }),
      })),
  }))
}

export const listPrograms = (userId: string) => loadPrograms('p.user_id = ?', [userId])

export async function getProgram(userId: string, id: string) {
  const [program] = await loadPrograms('p.id = ? AND p.user_id = ?', [id, userId])
  return program ?? null
}

export async function createProgram(userId: string, input: ProgramInput) {
  const id = randomUUID()
  const ts = now()
  await db.batch(
    [
      {
        sql: `INSERT INTO programs (id, user_id, name, description, goal, template_id, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          userId,
          input.name,
          input.description,
          input.goal ?? null,
          input.templateId ?? null,
          ts,
          ts,
        ],
      },
      ...insertDays(id, input.days),
    ],
    'write',
  )
  return (await getProgram(userId, id))!
}

/** Replaces the program's name, description and all of its days/exercises. */
export async function replaceProgram(userId: string, id: string, input: ProgramInput) {
  await db.batch(
    [
      {
        sql: `UPDATE programs SET name = ?, description = ?, updated_at = ?
              WHERE id = ? AND user_id = ?`,
        args: [input.name, input.description, now(), id, userId],
      },
      ...deleteDays(id),
      ...insertDays(id, input.days),
    ],
    'write',
  )
  return getProgram(userId, id)
}

export async function deleteProgram(id: string) {
  await db.batch(
    [...deleteDays(id), { sql: 'DELETE FROM programs WHERE id = ?', args: [id] }],
    'write',
  )
}
