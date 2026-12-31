import { BACK, FRONT, type Shape } from '../utils/bodyShapes'
import { muscleLevels, type Region } from '../utils/muscles'

const MIRROR = 'translate(100,0) scale(-1,1)'

function Figure({ shapes, levels, x, label }: { shapes: Shape[]; levels: Map<Region, 1 | 2>; x: number; label: string }) {
  const fill = (region?: Region) => {
    const level = region ? levels.get(region) : undefined
    return level === 2 ? 'body-main' : level === 1 ? 'body-also' : 'body-base'
  }
  return (
    <g transform={`translate(${x},0)`}>
      {shapes.map((s, i) => (
        <g key={i}>
          <path d={s.d} className={fill(s.region)} />
          {s.mirror && <path d={s.d} className={fill(s.region)} transform={MIRROR} />}
        </g>
      ))}
      <text x={50} y={214} textAnchor="middle" className="body-label">
        {label}
      </text>
    </g>
  )
}

/** Front and back of a body with the trained muscles highlighted. */
export default function BodyMap({ primary, secondary }: { primary: string[]; secondary: string[] }) {
  const levels = muscleLevels(primary, secondary)
  const main = [...levels].filter(([, l]) => l === 2).map(([r]) => r)
  return (
    <div className="body-map">
      <svg viewBox="0 0 210 218" role="img" aria-label={`Muscles worked: ${main.join(', ') || 'none'}`}>
        <Figure shapes={FRONT} levels={levels} x={0} label="Front" />
        <Figure shapes={BACK} levels={levels} x={110} label="Back" />
      </svg>
      <div className="body-legend" aria-hidden>
        <span>
          <i className="swatch body-main" /> Main muscles
        </span>
        <span>
          <i className="swatch body-also" /> Also worked
        </span>
      </div>
    </div>
  )
}
