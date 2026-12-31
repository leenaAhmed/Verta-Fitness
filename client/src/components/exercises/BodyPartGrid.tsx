import { Link } from 'react-router-dom'
import { BODY_PARTS } from '../../utils/bodyParts'
import { FlameIcon } from '../icons'

const MIRROR = 'translate(100,0) scale(-1,1)'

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
            <svg viewBox={`${figure.at} 64 64`} aria-hidden>
              {figure.shapes.map((s, i) => {
                const fill = s.region && figure.regions.includes(s.region) ? 'body-main' : 'body-base'
                return (
                  <g key={i} className={fill}>
                    <path d={s.d} />
                    {s.mirror && <path d={s.d} transform={MIRROR} />}
                  </g>
                )
              })}
            </svg>
          ) : (
            <FlameIcon className="part-icon" />
          )}
        </Link>
      ))}
    </div>
  )
}
