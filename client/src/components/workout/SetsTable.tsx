import type { ActiveExercise } from '../../utils/activeWorkout'
import { weightOptional } from '../../utils/activeWorkout'
import { formatNumber } from '../../utils/format'
import { CheckIcon } from '../icons'

interface Props {
  exercise: ActiveExercise
  /** The set that can be edited; -1 when every set is done. */
  activeSet: number
  onEdit: (setIndex: number) => void
  onChange: (setIndex: number, field: 'weight' | 'reps', value: string) => void
  onComplete: (setIndex: number) => void
  onUndo: (setIndex: number) => void
}

/** The sets of one exercise: kg, reps, last time's numbers and a ✓ per set. */
export default function SetsTable({ exercise, activeSet, onEdit, onChange, onComplete, onUndo }: Props) {
  return (
    <div className="sets" role="table" aria-label="Sets">
      <div className="sets-row head label" role="row">
        <span role="columnheader">#</span>
        <span role="columnheader">Kg</span>
        <span role="columnheader">Reps</span>
        <span role="columnheader">Prev</span>
        <span role="columnheader">
          <span className="sr-only">Done</span>
        </span>
      </div>
      {exercise.sets.map((s, i) => {
        const prev = exercise.history.last?.sets[i]
        const state = i === activeSet ? 'active' : s.done ? 'done' : 'upcoming'
        return (
          <div key={i} className={`sets-row ${state}`} role="row">
            <span className="n">{i + 1}</span>
            {state === 'active' ? (
              <>
                <input
                  inputMode="decimal"
                  placeholder={weightOptional(exercise) ? '0' : '–'}
                  aria-label={`Set ${i + 1} weight in kg`}
                  value={s.weight}
                  onChange={(e) => onChange(i, 'weight', e.target.value)}
                />
                <input
                  inputMode="numeric"
                  placeholder="–"
                  aria-label={`Set ${i + 1} reps`}
                  value={s.reps}
                  onChange={(e) => onChange(i, 'reps', e.target.value)}
                />
              </>
            ) : (
              <>
                <button type="button" className="cell" aria-label={`Edit set ${i + 1} weight`} onClick={() => onEdit(i)}>
                  {s.weight || '–'}
                </button>
                <button type="button" className="cell" aria-label={`Edit set ${i + 1} reps`} onClick={() => onEdit(i)}>
                  {s.reps || '–'}
                </button>
              </>
            )}
            <span className="prev">{prev ? `${formatNumber(prev.weightKg)}×${prev.reps}` : '–'}</span>
            {state === 'active' ? (
              <button
                type="button"
                className="set-check primary"
                aria-label={`Complete set ${i + 1}`}
                onClick={() => onComplete(i)}
              >
                <CheckIcon />
              </button>
            ) : s.done ? (
              <button
                type="button"
                className="set-check on"
                aria-label={`Set ${i + 1} done. Tap to undo`}
                onClick={() => onUndo(i)}
              >
                <CheckIcon />
              </button>
            ) : (
              <span />
            )}
          </div>
        )
      })}
    </div>
  )
}
