import { BACK, FRONT, type Shape } from './bodyShapes'
import type { Region } from './muscles'

interface BodyPart {
  /** The name in the exercise data. */
  value: string
  label: string
  /** The part of the figure to show, as "x y" of a 64-unit square. Cardio has none. */
  figure?: { shapes: Shape[]; at: string; regions: Region[] }
}

export const BODY_PARTS: BodyPart[] = [
  { value: 'chest', label: 'Chest', figure: { shapes: FRONT, at: '18 14', regions: ['chest'] } },
  { value: 'back', label: 'Back', figure: { shapes: BACK, at: '18 28', regions: ['lats', 'upperBack', 'lowerBack', 'traps'] } },
  { value: 'upper legs', label: 'Legs', figure: { shapes: FRONT, at: '18 92', regions: ['quads', 'adductors'] } },
  { value: 'waist', label: 'Core', figure: { shapes: FRONT, at: '18 40', regions: ['abs', 'obliques'] } },
  { value: 'shoulders', label: 'Shoulders', figure: { shapes: FRONT, at: '18 8', regions: ['delts'] } },
  { value: 'upper arms', label: 'Arms', figure: { shapes: FRONT, at: '6 28', regions: ['biceps'] } },
  { value: 'lower legs', label: 'Calves', figure: { shapes: BACK, at: '18 142', regions: ['calves'] } },
  { value: 'lower arms', label: 'Forearms', figure: { shapes: FRONT, at: '6 46', regions: ['forearms'] } },
  { value: 'cardio', label: 'Cardio' },
  { value: 'neck', label: 'Neck', figure: { shapes: FRONT, at: '18 -4', regions: ['traps'] } },
]

export const bodyPartLabel = (value: string) => BODY_PARTS.find((p) => p.value === value)?.label ?? value
