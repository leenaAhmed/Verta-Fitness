import type { ProgramExercise } from '../../types'
import { figureFor } from '../../utils/figure'
import { regionsOf } from '../../utils/muscles'
import { FlameIcon } from '../icons'
import MuscleFigure from '../MuscleFigure'

/** The muscles a day trains. A flame when it is all cardio. */
export default function DayFigure({ exercises }: { exercises: ProgramExercise[] }) {
  const figure = figureFor(regionsOf(exercises.map((e) => e.exercise?.target ?? '')))
  return figure ? <MuscleFigure {...figure} /> : <FlameIcon className="part-icon" />
}
