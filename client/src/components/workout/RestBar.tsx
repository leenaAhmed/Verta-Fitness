import { formatClock } from '../../utils/format'
import { CloseIcon } from '../icons'

const REST_STEP_MS = 15_000

interface Props {
  /** Milliseconds of rest left; negative once the rest is over. */
  left: number
  /** Adds time, or stops the timer with null. */
  onChange: (ms: number | null) => void
}

/** Floating rest timer shown after a set is ticked. */
export default function RestBar({ left, onChange }: Props) {
  return (
    <div className={`rest-bar${left < 0 ? ' over' : ''}`} role="timer" aria-label="Rest timer">
      <span className="count">
        {left < 0 ? '−' : ''}
        {formatClock(Math.abs(left) + (left > 0 ? 999 : 0))}
      </span>
      <button type="button" className="plus" onClick={() => onChange(REST_STEP_MS)}>
        +15 s
      </button>
      <button type="button" className="icon-btn lg" aria-label="Stop rest timer" onClick={() => onChange(null)}>
        <CloseIcon />
      </button>
    </div>
  )
}
