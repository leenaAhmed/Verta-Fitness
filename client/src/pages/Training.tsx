import { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { programsApi, statsApi } from '../api/endpoints'
import { PlusIcon } from '../components/icons'
import DaySheet from '../components/training/DaySheet'
import NextUpCard from '../components/training/NextUpCard'
import ProgramCard from '../components/training/ProgramCard'
import ProgramIdeas from '../components/training/ProgramIdeas'
import WeekStrip from '../components/training/WeekStrip'
import { useApi } from '../hooks/useApi'
import { useUser } from '../hooks/useAuth'
import { useStartWorkout } from '../hooks/useStartWorkout'
import type { ProgramTemplate } from '../types'
import { useActiveWorkout } from '../utils/activeWorkout'
import { toast } from '../utils/dialogs'
import { localDayKey } from '../utils/format'
import { nextUp, todayKey, type NextUp } from '../utils/training'

export default function Training() {
  const user = useUser()
  const active = useActiveWorkout()
  const { data: programs, error: loadError, reload } = useApi(programsApi.list)
  const { data: templates } = useApi(() => programsApi.templates())
  const { data: stats, error: statsError } = useApi(statsApi.get)
  const { start, startingDay, error: startError } = useStartWorkout()
  const [open, setOpen] = useState<NextUp | null>(null)
  const [addError, setAddError] = useState<string | null>(null)

  const isActive = (item: NextUp) => active?.programId === item.program.id && active.dayId === item.day.id
  const actionFor = (item: NextUp) => (isActive(item) ? 'Resume workout' : 'Start workout')

  // Without the history the plan still works, from its first day.
  const ready = programs && (stats || statsError)
  const recent = stats?.training.recent ?? []
  const inProgress = programs
    ?.flatMap((program) => program.days.map((day) => ({ program, day })))
    .find(isActive)
  const next = ready ? (inProgress ?? nextUp(programs, recent)) : null
  const trainedToday = recent.some((w) => localDayKey(w.finishedAt) === todayKey())
  const error = addError ?? startError ?? loadError

  async function add(t: ProgramTemplate) {
    setAddError(null)
    try {
      await programsApi.useTemplate(t.id)
      reload()
      toast(`${t.name} added to your plan`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setAddError(errorMessage(err))
    }
  }

  return (
    <section className="stack library">
      <div className="spread">
        <div>
          <p className="label">Hi, {user.name}</p>
          <h1>Training</h1>
        </div>
        <Link to="/programs/new" className="icon-btn lg" aria-label="Create a program">
          <PlusIcon />
        </Link>
      </div>

      {error && <p className="form-error">{error}</p>}
      <WeekStrip streakWeeks={stats?.training.streakWeeks ?? 0} />
      {!ready && !loadError && <div className="next-loading skeleton" role="status" aria-label="Loading" />}

      {next && (
        <NextUpCard
          next={next}
          label={isActive(next) ? 'In progress' : trainedToday ? 'Done for today. Next up' : 'Next up'}
          action={actionFor(next)}
          sets={isActive(next) ? active?.exercises.flatMap((e) => e.sets) : undefined}
          busy={startingDay !== null}
          onStart={() => start(next.program, next.day.id!)}
          onPreview={() => setOpen(next)}
        />
      )}
      {programs?.length === 0 && (
        <div className="card empty">
          <h3>Let’s get you a plan</h3>
          <p>Pick a program below, or tap + to build your own.</p>
        </div>
      )}

      {ready &&
        programs.map((program) => (
          <ProgramCard
            key={program.id}
            program={program}
            nextDayId={next?.day.id}
            activeDayId={active?.programId === program.id ? active.dayId : undefined}
            onOpen={setOpen}
          />
        ))}

      {templates && programs && (
        <ProgramIdeas templates={templates} added={new Set(programs.map((p) => p.templateId))} onAdd={add} />
      )}

      <DaySheet
        item={open}
        action={open ? actionFor(open) : ''}
        busy={startingDay !== null}
        onStart={(item) => {
          setOpen(null)
          start(item.program, item.day.id!)
        }}
        onClose={() => setOpen(null)}
      />
    </section>
  )
}
