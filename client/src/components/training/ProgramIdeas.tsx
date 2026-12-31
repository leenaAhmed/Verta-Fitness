import { useState } from 'react'
import { useUser } from '../../hooks/useAuth'
import type { ProgramTemplate } from '../../types'
import { goalLabel } from '../../utils/format'
import { daySize, exerciseCount, splitDayName } from '../../utils/training'
import { DumbbellIcon, HomeIcon } from '../icons'
import Modal from '../Modal'
import MiniThumbs from '../programs/MiniThumbs'

interface Props {
  templates: ProgramTemplate[]
  /** Templates that are already in the plan. */
  added: Set<string | null>
  onAdd: (template: ProgramTemplate) => Promise<void>
}

/** Ready-made programs to swipe through, the ones for the user's goal first. */
export default function ProgramIdeas({ templates, added, onAdd }: Props) {
  const user = useUser()
  const [place, setPlace] = useState<'gym' | 'home'>('gym')
  const [open, setOpen] = useState<ProgramTemplate | null>(null)
  const [adding, setAdding] = useState(false)
  const shown = templates
    .filter((t) => t.place === place)
    .sort((a, b) => Number(b.goal === user.goal) - Number(a.goal === user.goal))

  async function add(t: ProgramTemplate) {
    setAdding(true)
    await onAdd(t)
    setAdding(false)
    setOpen(null)
  }

  return (
    <>
      <h2 className="library-heading">Find a program</h2>
      <div className="segmented" role="group" aria-label="Where you train">
        <button type="button" aria-pressed={place === 'gym'} onClick={() => setPlace('gym')}>
          <DumbbellIcon /> At the gym
        </button>
        <button type="button" aria-pressed={place === 'home'} onClick={() => setPlace('home')}>
          <HomeIcon /> At home
        </button>
      </div>
      <div className="swipe" key={place}>
        {shown.map((t) => (
          <button key={t.id} type="button" className="card program-idea" onClick={() => setOpen(t)}>
            <span className="tag tag-accent">
              {added.has(t.id) ? 'In your plan' : t.goal === user.goal ? 'For your goal' : goalLabel(t.goal)}
            </span>
            <strong className="program-idea-name">{t.name}</strong>
            {t.days.map((d) => (
              <span key={d.name} className="program-idea-day">
                <span className="grow">
                  <strong className="truncate">{splitDayName(d.name).title}</strong>
                  <span className="muted small">{exerciseCount(d.exercises.length)}</span>
                </span>
                <MiniThumbs exercises={d.exercises} />
              </span>
            ))}
          </button>
        ))}
      </div>

      <Modal
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open?.name}
        footer={
          open && (
            <button type="button" className="btn btn-block" disabled={adding || added.has(open.id)} onClick={() => add(open)}>
              {added.has(open.id) ? 'Already in your plan' : adding ? 'Adding…' : 'Add to my plan'}
            </button>
          )
        }
      >
        <p className="muted">{open?.description}</p>
        {place === 'home' && <p className="muted small">No equipment needed, just some floor space.</p>}
        <div className="list-rows">
          {open?.days.map((d) => (
            <div key={d.name}>
              <span>
                <strong>{splitDayName(d.name).title}</strong>
                <span className="muted small idea-day">
                  {daySize(d.exercises)}
                </span>
              </span>
              <MiniThumbs exercises={d.exercises} />
            </div>
          ))}
        </div>
      </Modal>
    </>
  )
}
