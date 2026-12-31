import type { ChallengeMetric } from '../../types'
import { formatAmount, GOAL_STEPS } from '../../utils/challenges'
import RulerPicker from '../RulerPicker'

interface Props {
  metric: ChallengeMetric
  days: number
  value: number
  onChange: (value: number) => void
}

/** Workout days are picked on a small calendar, minutes and kilos on a ruler. */
export default function GoalPicker({ metric, days, value, onChange }: Props) {
  if (metric !== 'gym_days') {
    const { unit, step, max } = GOAL_STEPS[metric]
    return (
      <RulerPicker
        key={`${metric}-${days}`} // starts over from the new suggestion
        label="Goal"
        unit={unit}
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
      />
    )
  }
  return (
    <>
      <p className="goal-days-value">
        <strong>{value}</strong> of {days} days
      </p>
      <div className="goal-days" role="group" aria-label="Goal in workout days">
        {Array.from({ length: days }, (_, i) => (
          <button
            key={i}
            type="button"
            className={i < value ? 'on' : undefined}
            aria-label={formatAmount(metric, i + 1)}
            aria-pressed={i + 1 === value}
            onClick={() => onChange(i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </>
  )
}
