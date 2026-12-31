interface Props {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

/** An iOS-style on/off row. */
export default function Switch({ label, hint, checked, disabled, onChange }: Props) {
  return (
    <label className="switch-row">
      <span className="grow">
        <strong>{label}</strong>
        {hint && <span className="muted small">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        className="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}
