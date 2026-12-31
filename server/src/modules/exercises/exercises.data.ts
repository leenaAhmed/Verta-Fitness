import { readFileSync } from 'node:fs'
import { env } from '../../config/env.js'

interface RawExercise {
  id: string
  name: string
  bodyPart: string
  target: string
  equipment: string
  secondaryMuscles: string[]
  steps: string[]
  image: string
  gif: string
}

export interface Exercise {
  id: string
  name: string
  bodyPart: string
  target: string
  equipment: string
  secondaryMuscles: string[]
  steps: string[]
  imageUrl: string
  gifUrl: string
}

/** The fields shown in lists and inside programs. */
export type ExerciseSummary = Omit<Exercise, 'steps' | 'secondaryMuscles'>

const raw: RawExercise[] = JSON.parse(
  readFileSync(new URL('../../../data/exercises.json', import.meta.url), 'utf8'),
)

const media = (path: string) => new URL(path, env.exerciseMediaBaseUrl).toString()

export const exercises: Exercise[] = raw.map(({ image, gif, ...rest }) => ({
  ...rest,
  imageUrl: media(image),
  gifUrl: media(gif),
}))

const byId = new Map(exercises.map((e) => [e.id, e]))

export const getExercise = (id: string) => byId.get(id) ?? null

/*
 * "body weight" in the dataset only means no added load: many of those still need
 * a pull-up bar, a bench or straps. These words in the name or steps give them away.
 */
const NEEDS_GEAR =
  /\b(bar|bars|barbell|bench|chair|box|rings?|straps?|suspended|suspension|platform|wheel|machine|bands?|board|staircase|stairs?|towel|dips?|pull[- ]?ups?|chin[- ]?ups?|muscle[- ]?ups?|inverted row|hanging|step (?:or|edge)|edge of a|raised surface|elevated surface|dumbbells?|rope|captains)\b/i
// Gear that shows only in the pictures, or moves that aren't sensible at home.
const NOT_AT_HOME = new Set([
  '0002', '1405', '3544', '1271', '1275', '1772', '0459', '0865', '0634', '1495', '2567', '1775', '1489', '1398',
  '2802', '2801', '3543', '0279', '3327', '0668', '0696', '0684', '0816', '0284', '0628', '0858', '3303', '3296', '3315', '3299', '3300', '3298', '3314', '3292', '3318', '3291', '3301',
])

/** Can be done at home with nothing but the floor (and maybe a wall). */
export const needsNoEquipment = (e: Pick<Exercise, 'id' | 'name' | 'equipment' | 'steps'>) =>
  e.equipment === 'body weight' && !NOT_AT_HOME.has(e.id) && !NEEDS_GEAR.test(`${e.name} ${e.steps.join(' ')}`)

export function toSummary(e: Exercise): ExerciseSummary {
  const { steps: _steps, secondaryMuscles: _secondary, ...summary } = e
  return summary
}

const distinct = (key: 'bodyPart' | 'equipment' | 'target') =>
  [...new Set(exercises.map((e) => e[key]))].sort()

const count = (test: (e: Exercise) => boolean) => exercises.filter(test).length
const bodyParts = distinct('bodyPart')

export const filterOptions = {
  bodyParts,
  bodyPartCounts: Object.fromEntries(bodyParts.map((p) => [p, count((e) => e.bodyPart === p)])),
  homeCount: count(needsNoEquipment),
  equipment: distinct('equipment'),
  targets: distinct('target'),
}

export const MEDIA_ATTRIBUTION = '© Gym visual — https://gymvisual.com/'
