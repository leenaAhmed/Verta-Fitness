import type { Program, ProgramDay, ProgramExercise, Stats } from '../types'
import { localDayKey } from './format'
import { parsePlan } from './workoutPlan'

/** "Push — chest, shoulders" becomes a title and a second line. */
export function splitDayName(name: string) {
  const [title, ...rest] = name.split(' — ')
  return { title, detail: rest.join(' — ') }
}

/** "5 exercises · 16 sets", from the sets written in the program. */
export function daySize(exercises: ProgramExercise[]) {
  const sets = exercises.reduce((sum, e) => sum + parsePlan(e.notes).sets, 0)
  return exercises.length ? `${exerciseCount(exercises.length)} · ${sets} sets` : 'No exercises yet'
}

export const exerciseCount = (n: number) => `${n} ${n === 1 ? 'exercise' : 'exercises'}`

export interface NextUp {
  program: Program
  day: ProgramDay
}

/** The day after the last one finished, in the program trained most recently. */
export function nextUp(programs: Program[], recent: Stats['training']['recent']): NextUp | null {
  const usable = programs.filter((p) => p.days.some((d) => d.exercises.length))
  const last = recent.find((w) => usable.some((p) => p.id === w.programId))
  const program = usable.find((p) => p.id === last?.programId) ?? usable[0]
  if (!program) return null
  const done = program.days.findIndex((d) => d.name === last?.dayName)
  const inOrder = [...program.days.slice(done + 1), ...program.days.slice(0, done + 1)]
  return { program, day: inOrder.find((d) => d.exercises.length)! }
}

export const todayKey = () => localDayKey(new Date())

/** Monday to Sunday of this week, at midnight local time. */
export function thisWeek() {
  const today = new Date()
  const monday = today.getDate() - ((today.getDay() + 6) % 7)
  return Array.from({ length: 7 }, (_, i) => new Date(today.getFullYear(), today.getMonth(), monday + i))
}
