import { useState, type ReactNode } from 'react'
import { exercisesApi, workoutsApi } from '../../api/endpoints'
import { useApi } from '../../hooks/useApi'
import { formatSet } from '../../utils/format'
import BodyMap from '../BodyMap'
import Modal, { Lightbox } from '../Modal'
import Spinner from '../Spinner'
import ExerciseMedia from './ExerciseMedia'

interface Props {
  exerciseId: string | null
  onClose: () => void
  /** Extra content shown above the instructions, e.g. sets/reps notes. */
  notes?: string
  footer?: ReactNode
}

/** Shows how to do an exercise: the animation (tap for full size), muscles and steps. */
export default function ExerciseModal({ exerciseId, onClose, notes, footer }: Props) {
  const { data: exercise, error } = useApi(
    () => (exerciseId ? exercisesApi.get(exerciseId) : Promise.resolve(undefined)),
    [exerciseId],
  )
  const { data: history } = useApi(
    () => (exerciseId ? workoutsApi.history([exerciseId]) : Promise.resolve(undefined)),
    [exerciseId],
  )
  const best = exerciseId ? history?.[exerciseId]?.best : null
  const [zoomed, setZoomed] = useState(false)
  const current = exercise && exercise.id === exerciseId ? exercise : undefined

  return (
    <Modal open={Boolean(exerciseId)} onClose={onClose} title={current?.name ?? 'Exercise'} footer={footer}>
      {error && <p className="form-error">{error}</p>}
      {!current && !error && <Spinner />}
      {current && (
        <div className="exercise-detail">
          <button
            type="button"
            className="media-button detail-media"
            onClick={() => setZoomed(true)}
            aria-label="Show animation full size"
            // The still picture shows until the animation has loaded.
            style={{ backgroundImage: `url("${current.imageUrl}")` }}
          >
            <ExerciseMedia src={current.gifUrl} alt={`How to do ${current.name}`} />
          </button>
          <div className="stack">
            <div className="wk-chips">
              <div>
                <span className="label">Muscle</span>
                <strong className="capitalize">{current.target}</strong>
              </div>
              <div>
                <span className="label">Gear</span>
                <strong className="capitalize">{current.equipment}</strong>
              </div>
              <div>
                <span className="label">Your best</span>
                <strong>{best ? formatSet(best) : 'None yet'}</strong>
              </div>
            </div>
            {notes && (
              <p>
                <strong>Plan: </strong>
                {notes}
              </p>
            )}
            <div className="stack-sm">
              <h4>How to do it</h4>
              <ol className="steps-list">
                {current.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
            <div className="stack-sm">
              <h4>Muscles worked</h4>
              <BodyMap primary={[current.target]} secondary={current.secondaryMuscles} />
              {current.secondaryMuscles.length > 0 && (
                <p className="small muted" style={{ textAlign: 'center' }}>
                  Also works: <span className="capitalize">{current.secondaryMuscles.join(', ')}</span>
                </p>
              )}
            </div>
          </div>
          <Lightbox
            src={zoomed ? current.gifUrl : null}
            alt={`How to do ${current.name}`}
            onClose={() => setZoomed(false)}
          />
        </div>
      )}
    </Modal>
  )
}
