import { useEffect, useRef, useState } from 'react'
import { useExerciseSearch } from '../../hooks/useExerciseSearch'
import ExerciseMedia from './ExerciseMedia'
import ExerciseModal from './ExerciseModal'
import type { FilterValues } from './filters'

/** Matching exercises as cards. More load by themselves near the end. */
export default function ExerciseResults({ filters, onClear }: { filters: FilterValues; onClear: () => void }) {
  const { items, total, loading, error, loadMore, hasMore } = useExerciseSearch(filters)
  const [openId, setOpenId] = useState<string | null>(null)
  const first = loading && !items.length

  return (
    <>
      <p className="muted small" role="status">
        {first ? 'Searching…' : `${total.toLocaleString()} ${total === 1 ? 'exercise' : 'exercises'}`}
      </p>
      {error && <p className="form-error">{error}</p>}

      {!loading && !items.length && !error && (
        <div className="card empty">
          <h3>No exercises found</h3>
          <p style={{ marginBottom: 12 }}>Try another word or fewer filters.</p>
          <button type="button" className="btn btn-secondary" onClick={onClear}>
            Clear all
          </button>
        </div>
      )}

      <div className="exercise-grid">
        {first && Array.from({ length: 6 }, (_, i) => <div key={i} className="exercise-card skeleton" aria-hidden />)}
        {items.map((e) => (
          <button key={e.id} type="button" className="exercise-card" onClick={() => setOpenId(e.id)}>
            <div className="thumb">
              <ExerciseMedia src={e.imageUrl} alt="" />
            </div>
            <div className="body">
              <div className="name">{e.name}</div>
              <div className="muted small capitalize truncate">
                {e.target} · {e.equipment}
              </div>
            </div>
          </button>
        ))}
      </div>

      {hasMore && !error && <LoadMore key={items.length} busy={loading} onVisible={loadMore} />}
      {hasMore && error && (
        <button type="button" className="btn btn-secondary btn-block" disabled={loading} onClick={loadMore}>
          Try again
        </button>
      )}
      <ExerciseModal exerciseId={openId} onClose={() => setOpenId(null)} />
    </>
  )
}

function LoadMore({ busy, onVisible }: { busy: boolean; onVisible: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(onVisible)
  useEffect(() => {
    latest.current = onVisible
  })

  useEffect(() => {
    if (busy || !ref.current) return
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && latest.current(), {
      rootMargin: '600px',
    })
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [busy])

  return (
    <div ref={ref} className="load-more muted small" aria-hidden>
      Loading more…
    </div>
  )
}
