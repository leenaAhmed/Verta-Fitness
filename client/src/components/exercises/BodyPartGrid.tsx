import { Link } from 'react-router-dom'
import { BODY_PARTS } from '../../utils/bodyParts'
import { FlameIcon } from '../icons'
import MuscleFigure from '../MuscleFigure'

/** The library's front page: one card per body part, with that part lit up. */
export default function BodyPartGrid({ counts }: { counts?: Record<string, number> }) {
  return (
    <div className="part-grid">
      {BODY_PARTS.map(({ value, label, figure }) => (
        <Link key={value} to={`/exercises?part=${encodeURIComponent(value)}`} className="part-card">
          <span>
            <strong>{label}</strong>
            <span className="small">{counts?.[value] ? `${counts[value]} moves` : '\u00a0'}</span>
          </span>
          {figure ? (
            <MuscleFigure shapes={figure.shapes} regions={figure.regions} viewBox={`${figure.at} 64 64`} />
          ) : (
            <FlameIcon className="part-icon" />
          )}
        </Link>
      ))}
    </div>
  )
}
