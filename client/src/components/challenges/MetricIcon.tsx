import type { ChallengeMetric } from '../../types'
import { ClockIcon, DumbbellIcon, FlameIcon } from '../icons'

const ICONS = { gym_days: FlameIcon, minutes: ClockIcon, volume: DumbbellIcon }

export default function MetricIcon({ metric, className }: { metric: ChallengeMetric; className?: string }) {
  const Icon = ICONS[metric]
  return <Icon className={className} />
}
