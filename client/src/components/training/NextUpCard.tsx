import { daySize, splitDayName, type NextUp } from '../../utils/training'
import { ChevronRightIcon } from '../icons'
import DayFigure from './DayFigure'

interface Props {
  next: NextUp
  label: string
  action: string
  /** The sets of the workout in progress. */
  sets?: { done: boolean }[]
  busy: boolean
  onStart: () => void
  onPreview: () => void
}

/** The one thing to do now. */
export default function NextUpCard({ next, label, action, sets, busy, onStart, onPreview }: Props) {
  const { title, detail } = splitDayName(next.day.name)
  const done = sets?.filter((s) => s.done).length ?? 0
  return (
    <div className="page-hero next-up">
      <div className="next-figure">
        <DayFigure exercises={next.day.exercises} />
      </div>
      <p className="label">{label}</p>
      <h2>{title}</h2>
      <p className="page-hero-sub">{detail || next.program.name}</p>
      <button type="button" className="next-preview" onClick={onPreview}>
        {daySize(next.day.exercises)} <ChevronRightIcon />
      </button>
      {sets && (
        <div className="next-progress">
          <span className="small">
            {done} of {sets.length} sets done
          </span>
          <i aria-hidden>
            <b style={{ width: `${(done / sets.length) * 100}%` }} />
          </i>
        </div>
      )}
      <button type="button" className="btn btn-block next-start" disabled={busy} onClick={onStart}>
        {busy ? 'Starting…' : action}
      </button>
    </div>
  )
}
