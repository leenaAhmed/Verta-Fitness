import type { ReactNode } from 'react'

interface Props {
  value: number
  max: number
  /** For screen readers. */
  label: string
  children: ReactNode
}

const RADIUS = 42

/** Progress toward a goal as a ring that fills up, with something in the middle. */
export default function ProgressRing({ value, max, label, children }: Props) {
  const share = Math.min(1, value / max)
  return (
    <div
      className="ring"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={RADIUS} />
        {share > 0 && (
          <circle cx="50" cy="50" r={RADIUS} className="ring-fill" pathLength={100} strokeDasharray={`${share * 100} 100`} />
        )}
      </svg>
      <span>{children}</span>
    </div>
  )
}
