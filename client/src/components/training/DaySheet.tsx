import { useState } from 'react'
import { exerciseCount, splitDayName, type NextUp } from '../../utils/training'
import ExerciseModal from '../exercises/ExerciseModal'
import Modal from '../Modal'
import ExerciseRow from '../programs/ExerciseRow'

interface Props {
  /** Null closes the sheet. */
  item: NextUp | null
  action: string
  busy: boolean
  onStart: (item: NextUp) => void
  onClose: () => void
}

/** What a day holds, before starting it. */
export default function DaySheet({ item, action, busy, onStart, onClose }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const day = item?.day
  const name = splitDayName(day?.name ?? '')
  const opened = day?.exercises.find((e) => e.id === openId)

  return (
    <>
      <Modal
        open={item !== null}
        onClose={onClose}
        title={name.title}
        footer={
          item && (
            <button type="button" className="btn btn-block" disabled={busy} onClick={() => onStart(item)}>
              {busy ? 'Starting…' : action}
            </button>
          )
        }
      >
        <div className="day-sheet">
          <p className="muted small">
            {exerciseCount(day?.exercises.length ?? 0)}
            {name.detail && ` · ${name.detail}`}
          </p>
          {day?.exercises.map((e, i) => (
            <ExerciseRow key={e.id} item={e} position={i + 1} onOpen={() => setOpenId(e.id!)} />
          ))}
        </div>
      </Modal>
      <ExerciseModal exerciseId={opened?.exerciseId ?? null} notes={opened?.notes} onClose={() => setOpenId(null)} />
    </>
  )
}
