import { useExerciseSearch } from '../../hooks/useExerciseSearch'
import type { ExerciseFilters } from '../../types'
import Modal from '../Modal'
import { NO_EQUIPMENT, type FilterValues } from './filters'

interface Props {
  open: boolean
  onClose: () => void
  value: FilterValues
  options: ExerciseFilters | undefined
  onChange: (patch: Partial<FilterValues>) => void
}

export default function FilterSheet({ open, ...props }: Props) {
  return (
    <Modal open={open} onClose={props.onClose} title="Filters">
      <Filters {...props} />
    </Modal>
  )
}

function Filters({ onClose, value, options, onChange }: Omit<Props, 'open'>) {
  const { total, loading } = useExerciseSearch(value)

  const chips = (label: string, key: 'target' | 'equipment', list: { value: string; label: string }[]) => (
    <div className="stack-sm" role="group" aria-label={label}>
      <h4>{label}</h4>
      <div className="chip-wrap">
        {list.map((o) => {
          const on = value[key] === o.value
          return (
            <button
              key={o.value}
              type="button"
              className={`chip${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => onChange({ [key]: on ? '' : o.value })}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
  const plain = (list: string[] = []) => list.map((o) => ({ value: o, label: o }))

  return (
    <div className="stack filter-sheet">
      {chips('Equipment', 'equipment', [{ value: NO_EQUIPMENT, label: '🏠 None, at home' }, ...plain(options?.equipment)])}
      {chips('Muscle', 'target', plain(options?.targets))}
      <div className="filter-actions">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={!value.equipment && !value.target}
          onClick={() => onChange({ equipment: '', target: '' })}
        >
          Reset
        </button>
        <button type="button" className="btn" onClick={onClose}>
          {loading ? 'Searching…' : `Show ${total.toLocaleString()} exercises`}
        </button>
      </div>
    </div>
  )
}
