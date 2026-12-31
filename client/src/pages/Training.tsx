import { useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { programsApi } from '../api/endpoints'
import { ChevronRightIcon, DumbbellIcon, HomeIcon, MoreIcon, PlusIcon } from '../components/icons'
import MiniThumbs from '../components/programs/MiniThumbs'
import Spinner from '../components/Spinner'
import { useUser } from '../hooks/useAuth'
import { useApi } from '../hooks/useApi'
import { useStartWorkout } from '../hooks/useStartWorkout'
import type { ProgramTemplate } from '../types'
import { useActiveWorkout } from '../utils/activeWorkout'
import { toast } from '../utils/dialogs'
import { goalLabel } from '../utils/format'

export default function Training() {
  const user = useUser()
  const active = useActiveWorkout()
  const programs = useApi(programsApi.list)
  const templates = useApi(() => programsApi.templates(), [])
  const { start, startingDay, error: startError } = useStartWorkout()
  const [place, setPlace] = useState<'gym' | 'home'>('gym')
  const [showAllGoals, setShowAllGoals] = useState(false)
  const [adopting, setAdopting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const suggested = (templates.data ?? []).filter((t) => t.place === place && (showAllGoals || t.goal === user.goal))

  async function adopt(t: ProgramTemplate) {
    setAdopting(t.id)
    setError(null)
    try {
      await programsApi.useTemplate(t.id)
      programs.reload()
      toast(`${t.name} added to your plan`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setAdopting(null)
    }
  }

  return (
    <section className="stack">
      <div className="spread page-hero">
        <div>
          <p className="label">Hi, {user.name}</p>
          <h1>My plan</h1>
          <p className="page-hero-sub">{goalLabel(user.goal)}, one workout at a time.</p>
        </div>
        <Link to="/programs/new" className="icon-btn lg" aria-label="Create a program">
          <PlusIcon />
        </Link>
      </div>

      {(error || startError) && <p className="form-error">{error ?? startError}</p>}
      {programs.error && <p className="form-error">{programs.error}</p>}
      {programs.loading && !programs.data && <Spinner />}

      {programs.data?.length === 0 && (
        <div className="card empty">
          <h3>No programs yet</h3>
          <p>Add a suggested program below, or tap + to build your own.</p>
        </div>
      )}

      {programs.data?.map((p) => (
        <section key={p.id} className="card plan">
          <div className="plan-head">
            <div className="grow">
              <h3 className="truncate">
                <Link to={`/programs/${p.id}`}>{p.name}</Link>
              </h3>
              <p className="muted small">
                {p.days.length} {p.days.length === 1 ? 'day' : 'days'}
                {p.goal ? ` · ${goalLabel(p.goal)}` : ''}
              </p>
            </div>
            <Link to={`/programs/${p.id}`} className="icon-btn" aria-label={`${p.name}: details and editing`}>
              <MoreIcon />
            </Link>
          </div>
          {p.days.map((d, i) => {
            const isActive = active?.programId === p.id && active.dayId === d.id
            return (
              <button
                key={d.id}
                type="button"
                className="day-row"
                disabled={!d.exercises.length || startingDay !== null}
                onClick={() => start(p, d.id!)}
                aria-label={`${isActive ? 'Resume' : 'Start'} ${d.name}`}
              >
                <span className={`num${isActive ? ' active' : ''}`}>{i + 1}</span>
                <span className="grow">
                  <strong>{d.name}</strong>
                  <span className="muted small sub">
                    {startingDay === d.id
                      ? 'Starting…'
                      : isActive
                        ? 'In progress · tap to resume'
                        : `${d.exercises.length} exercises`}
                  </span>
                </span>
                <MiniThumbs exercises={d.exercises} />
                <ChevronRightIcon className="chev" />
              </button>
            )
          })}
        </section>
      ))}

      <div className="stack-sm" style={{ marginTop: 12 }}>
        <div className="spread">
          <h3>{showAllGoals ? 'All suggested programs' : `Suggested for: ${goalLabel(user.goal)}`}</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowAllGoals((v) => !v)}>
            {showAllGoals ? 'Only my goal' : 'Show all'}
          </button>
        </div>
        <div className="segmented" role="group" aria-label="Where you train">
          <button type="button" aria-pressed={place === 'gym'} onClick={() => setPlace('gym')}>
            <DumbbellIcon /> At the gym
          </button>
          <button type="button" aria-pressed={place === 'home'} onClick={() => setPlace('home')}>
            <HomeIcon /> At home
          </button>
        </div>
        {place === 'home' && <p className="muted small">No equipment needed, just some floor space.</p>}
        <div className="grid grid-2">
          {suggested.map((t) => (
            <article key={t.id} className="card program-card">
              <div className="spread">
                <h3>{t.name}</h3>
                <span className="tag tag-accent">{goalLabel(t.goal)}</span>
              </div>
              <p className="muted small">{t.description}</p>
              <div className="list-rows small">
                {t.days.map((d) => (
                  <div key={d.name}>
                    <strong>{d.name}</strong>
                    <MiniThumbs exercises={d.exercises} />
                  </div>
                ))}
              </div>
              <button type="button" className="btn" disabled={adopting !== null} onClick={() => adopt(t)}>
                {adopting === t.id ? 'Adding…' : 'Add to my plan'}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
