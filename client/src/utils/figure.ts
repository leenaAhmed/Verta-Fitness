import { BACK, FRONT, type Shape } from './bodyShapes'
import type { Region } from './muscles'

/** How far down the body each muscle is, in figure units. */
const HEIGHT: Record<Region, number> = {
  traps: 35, delts: 39, chest: 43, upperBack: 48, biceps: 54, triceps: 54, lats: 64, abs: 71, obliques: 71,
  forearms: 77, lowerBack: 82, glutes: 99, adductors: 118, quads: 122, hamstrings: 129, calves: 170,
}

const shows = (shapes: Shape[], region: Region) => shapes.some((s) => s.region === region)

/** The side and part of the body that show the most of what was trained. Null when nothing can be drawn. */
export function figureFor(worked: Region[]) {
  const count = (shapes: Shape[]) => worked.filter((r) => shows(shapes, r)).length
  const shapes = count(BACK) > count(FRONT) ? BACK : FRONT
  const regions = [...new Set(worked)].filter((r) => shows(shapes, r))
  if (!regions.length) return null
  const heights = regions.map((r) => HEIGHT[r])
  const top = Math.min(...heights)
  const bottom = Math.max(...heights)
  const size = Math.max(66, bottom - top + 44)
  return { shapes, regions, viewBox: `${50 - size / 2} ${(top + bottom) / 2 - size / 2} ${size} ${size}` }
}
