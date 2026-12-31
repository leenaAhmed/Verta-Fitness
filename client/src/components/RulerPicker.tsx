import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { MinusIcon, PlusIcon } from './icons'

const TICK_PX = 10
const TICKS_PER_LABEL = 10

interface Props {
  label: string
  unit: string
  value: number
  onChange: (value: number) => void
  min: number
  max: number
  step: number
}

/** Picks a number by sliding a ruler under a needle, with − and + for the last bit. */
export default function RulerPicker({ label, unit, value, onChange, min, max, step }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(value)
  const placed = useRef(false)
  const touching = useRef(false)
  const drag = useRef<{ x: number; left: number } | null>(null)
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined)

  const decimals = step < 1 ? 1 : 0
  const count = Math.round((max - min) / step)
  const toIndex = (v: number) => Math.min(count, Math.max(0, Math.round((v - min) / step)))
  const toValue = (index: number) => Number((min + index * step).toFixed(decimals))

  // Puts the ruler on the value once it has a size (in a dialog that is after it
  // opens), and again when the size changes, e.g. on rotation.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(() => {
      if (!el.clientWidth) return
      el.scrollLeft = toIndex(latest.current) * TICK_PX
      placed.current = true
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      clearTimeout(settle.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max, step])

  /** Stops exactly on a mark, once nobody is holding the ruler. */
  function settleSoon() {
    clearTimeout(settle.current)
    settle.current = setTimeout(() => {
      const el = ref.current
      if (!el || touching.current || drag.current) return
      const left = Math.round(el.scrollLeft / TICK_PX) * TICK_PX
      if (Math.abs(el.scrollLeft - left) > 0.5) el.scrollTo({ left, behavior: 'smooth' })
    }, 140)
  }

  function onScroll() {
    if (!placed.current) return
    const next = toValue(Math.min(count, Math.max(0, Math.round(ref.current!.scrollLeft / TICK_PX))))
    if (next !== latest.current) {
      latest.current = next
      onChange(next)
    }
    settleSoon()
  }

  const move = (ticks: number) => {
    const index = Math.min(count, Math.max(0, toIndex(latest.current) + ticks))
    ref.current!.scrollTo({ left: index * TICK_PX, behavior: 'instant' })
  }

  function onKeyDown(e: KeyboardEvent) {
    const ticks: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: TICKS_PER_LABEL,
      PageDown: -TICKS_PER_LABEL,
      Home: -count,
      End: count,
    }
    if (!(e.key in ticks)) return
    e.preventDefault()
    move(ticks[e.key])
  }

  // Touch scrolls by itself; a mouse needs to be able to drag too.
  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse') return
    drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (drag.current) e.currentTarget.scrollLeft = drag.current.left - (e.clientX - drag.current.x)
  }
  function endDrag() {
    if (!drag.current) return
    drag.current = null
    settleSoon()
  }

  return (
    <div className="ruler">
      <div className="ruler-top">
        <button type="button" className="icon-btn lg" aria-label={`Less ${label.toLowerCase()}`} onClick={() => move(-1)}>
          <MinusIcon />
        </button>
        <p className="ruler-value" aria-hidden>
          {value.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
          <small>{unit}</small>
        </p>
        <button type="button" className="icon-btn lg" aria-label={`More ${label.toLowerCase()}`} onClick={() => move(1)}>
          <PlusIcon />
        </button>
      </div>
      <div className="ruler-window">
        <div
          ref={ref}
          className="ruler-scroll"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value.toFixed(decimals)} ${unit}`}
          onScroll={onScroll}
          onKeyDown={onKeyDown}
          onTouchStart={() => (touching.current = true)}
          onTouchEnd={() => {
            touching.current = false
            settleSoon()
          }}
          onTouchCancel={() => (touching.current = false)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <div className="ruler-track" style={{ width: count * TICK_PX }} aria-hidden>
            <div className="ruler-ticks">
              {Array.from({ length: Math.floor(count / TICKS_PER_LABEL) + 1 }, (_, i) => (
                <span key={i} style={{ left: i * TICKS_PER_LABEL * TICK_PX }}>
                  {toValue(i * TICKS_PER_LABEL).toLocaleString()}
                </span>
              ))}
            </div>
          </div>
        </div>
        <i className="ruler-needle" aria-hidden />
      </div>
      <p className="muted small ruler-hint">Slide the ruler</p>
    </div>
  )
}
