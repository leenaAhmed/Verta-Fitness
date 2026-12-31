import type { Shape } from '../utils/bodyShapes'
import type { Region } from '../utils/muscles'

const MIRROR = 'translate(100,0) scale(-1,1)'

/** Part of a body, with some muscles lit up. `viewBox` picks the part. */
export default function MuscleFigure({ shapes, regions, viewBox }: { shapes: Shape[]; regions: Region[]; viewBox: string }) {
  return (
    <svg viewBox={viewBox} aria-hidden>
      {shapes.map((s, i) => (
        <g key={i} className={s.region && regions.includes(s.region) ? 'body-main' : 'body-base'}>
          <path d={s.d} />
          {s.mirror && <path d={s.d} transform={MIRROR} />}
        </g>
      ))}
    </svg>
  )
}
