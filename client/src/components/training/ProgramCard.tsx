import { Link } from 'react-router-dom'
import type { Program } from '../../types'
import { goalLabel } from '../../utils/format'
import { daySize, splitDayName, type NextUp } from '../../utils/training'
import { ChevronRightIcon, MoreIcon } from '../icons'
import MiniThumbs from '../programs/MiniThumbs'

interface Props {
  program: Program
  /** The day the card at the top of the page is about. */
  nextDayId?: string
  activeDayId?: string
  onOpen: (item: NextUp) => void
}

/** A program with its days in order, and what each one holds. */
export default function ProgramCard({ program, nextDayId, activeDayId, onOpen }: Props) {
  return (
    <section className="card plan">
      <div className="plan-head">
        <div className="grow">
          <h3 className="truncate">
            <Link to={`/programs/${program.id}`}>{program.name}</Link>
          </h3>
          <p className="muted small">
            {program.days.length} {program.days.length === 1 ? 'day' : 'days'}
            {program.goal ? ` · ${goalLabel(program.goal)}` : ''}
          </p>
        </div>
        <Link to={`/programs/${program.id}`} className="icon-btn" aria-label={`${program.name}: details and editing`}>
          <MoreIcon />
        </Link>
      </div>
      {program.days.map((day, i) => {
        const { title, detail } = splitDayName(day.name)
        const isActive = day.id === activeDayId
        return (
          <button
            key={day.id}
            type="button"
            className="day-row"
            disabled={!day.exercises.length}
            onClick={() => onOpen({ program, day })}
          >
            <span className={`num${isActive ? ' active' : day.id === nextDayId ? ' next' : ''}`}>{i + 1}</span>
            <span className="grow">
              <strong>{title}</strong>
              {detail && <span className="muted small sub">{detail}</span>}
              <span className="small sub day-size">{isActive ? 'In progress' : daySize(day.exercises)}</span>
            </span>
            <MiniThumbs exercises={day.exercises} />
            <ChevronRightIcon className="chev" />
          </button>
        )
      })}
    </section>
  )
}
