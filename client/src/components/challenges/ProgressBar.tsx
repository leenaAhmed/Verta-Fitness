/** Progress toward a goal. The label is for screen readers. */
export default function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div
      className="ch-bar"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
    >
      <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  )
}
