import type { Goal } from '../users/users.repository.js'

export interface TemplateExercise {
  exerciseId: string
  notes: string
}

export interface ProgramTemplate {
  id: string
  goal: Goal
  place: 'gym' | 'home'
  name: string
  description: string
  days: { name: string; exercises: TemplateExercise[] }[]
}

// Exercise ids refer to server/data/exercises.json (checked at startup).
const ex = (exerciseId: string, notes: string): TemplateExercise => ({ exerciseId, notes })

export const templates: ProgramTemplate[] = [
  {
    id: 'muscle-ppl',
    goal: 'build_muscle',
    place: 'gym',
    name: 'Push / Pull / Legs',
    description:
      'Three days a week. Each muscle group gets a focused session with moderate weight and 8–15 reps.',
    days: [
      {
        name: 'Push — chest, shoulders, triceps',
        exercises: [
          ex('0025', '4 sets × 8–10 reps, rest 90 s'),
          ex('0314', '3 sets × 10–12 reps, rest 75 s'),
          ex('0405', '3 sets × 10 reps, rest 75 s'),
          ex('0334', '3 sets × 12–15 reps, rest 60 s'),
          ex('0241', '3 sets × 12 reps, rest 60 s'),
        ],
      },
      {
        name: 'Pull — back, biceps',
        exercises: [
          ex('0652', '4 sets × 6–10 reps, rest 90 s'),
          ex('0027', '4 sets × 8–10 reps, rest 90 s'),
          ex('0861', '3 sets × 10–12 reps, rest 75 s'),
          ex('0378', '3 sets × 15 reps, rest 60 s'),
          ex('0294', '3 sets × 10–12 reps, rest 60 s'),
          ex('0313', '3 sets × 12 reps, rest 60 s'),
        ],
      },
      {
        name: 'Legs — quads, hamstrings, calves',
        exercises: [
          ex('0043', '4 sets × 8 reps, rest 2 min'),
          ex('0085', '3 sets × 10 reps, rest 90 s'),
          ex('0739', '3 sets × 12 reps, rest 90 s'),
          ex('0599', '3 sets × 12 reps, rest 60 s'),
          ex('0585', '3 sets × 12–15 reps, rest 60 s'),
          ex('0594', '4 sets × 15 reps, rest 45 s'),
        ],
      },
    ],
  },
  {
    id: 'strength-5x5',
    goal: 'get_stronger',
    place: 'gym',
    name: 'Strength A / B',
    description:
      'Alternate days A and B, three times a week. Heavy compound lifts for 5 reps; add a little weight each week.',
    days: [
      {
        name: 'Day A',
        exercises: [
          ex('0043', '5 sets × 5 reps, rest 3 min'),
          ex('0025', '5 sets × 5 reps, rest 3 min'),
          ex('0027', '5 sets × 5 reps, rest 2 min'),
          ex('0472', '3 sets × 10 reps, rest 60 s'),
        ],
      },
      {
        name: 'Day B',
        exercises: [
          ex('0043', '5 sets × 5 reps, rest 3 min'),
          ex('0091', '5 sets × 5 reps, rest 2–3 min'),
          ex('0032', '1 heavy set × 5 reps after warm-up sets, rest 3 min'),
          ex('1326', '3 sets × as many reps as possible, rest 2 min'),
        ],
      },
    ],
  },
  {
    id: 'fatloss-circuits',
    goal: 'lose_weight',
    place: 'gym',
    name: 'Fat-burn circuits',
    description:
      'Three days a week. Move from one exercise to the next with little rest to keep your heart rate up.',
    days: [
      {
        name: 'Full-body circuit',
        exercises: [
          ex('1760', '3 rounds × 15 reps, rest 30 s'),
          ex('0662', '3 rounds × 12 reps, rest 30 s'),
          ex('0549', '3 rounds × 20 reps, rest 30 s'),
          ex('0499', '3 rounds × 10 reps, rest 30 s'),
          ex('0630', '3 rounds × 40 s, rest 20 s'),
          ex('1160', '3 rounds × 10 reps, rest 60 s'),
        ],
      },
      {
        name: 'Cardio and core',
        exercises: [
          ex('0685', '20 min at an easy, steady pace'),
          ex('2612', '5 × 1 min, rest 30 s'),
          ex('0276', '3 sets × 12 reps, rest 30 s'),
          ex('0687', '3 sets × 20 reps, rest 30 s'),
          ex('2135', '3 sets × 45 s hold, rest 30 s'),
        ],
      },
      {
        name: 'Legs and upper body',
        exercises: [
          ex('1460', '3 sets × 12 reps each leg, rest 45 s'),
          ex('0289', '3 sets × 12 reps, rest 45 s'),
          ex('0292', '3 sets × 12 reps each arm, rest 45 s'),
          ex('0431', '3 sets × 10 reps each leg, rest 45 s'),
          ex('0514', '3 sets × 15 reps, rest 60 s'),
        ],
      },
    ],
  },
  {
    id: 'fit-fullbody',
    goal: 'stay_fit',
    place: 'gym',
    name: 'Full-body basics',
    description:
      'Two or three days a week, alternating A and B. Simple dumbbell and bodyweight moves for overall fitness.',
    days: [
      {
        name: 'Day A',
        exercises: [
          ex('0662', '3 sets × 10–15 reps, rest 60 s'),
          ex('1760', '3 sets × 12 reps, rest 60 s'),
          ex('0292', '3 sets × 12 reps each arm, rest 60 s'),
          ex('0426', '3 sets × 10 reps, rest 60 s'),
          ex('0276', '3 sets × 10 reps, rest 45 s'),
        ],
      },
      {
        name: 'Day B',
        exercises: [
          ex('1459', '3 sets × 12 reps, rest 60 s'),
          ex('0336', '3 sets × 10 reps each leg, rest 60 s'),
          ex('0499', '3 sets × 10 reps, rest 60 s'),
          ex('0294', '3 sets × 12 reps, rest 45 s'),
          ex('0687', '3 sets × 20 reps, rest 45 s'),
          ex('2612', '5 min steady'),
        ],
      },
    ],
  },
  {
    id: 'home-muscle',
    goal: 'build_muscle',
    place: 'home',
    name: 'Home muscle builder',
    description:
      'Three days a week at home, no equipment. Slow, controlled reps: stop when you have one or two left.',
    days: [
      {
        name: 'Chest, shoulders, triceps',
        exercises: [
          ex('0662', '4 sets × 8–15 reps, rest 75 s'),
          ex('0259', '3 sets × 8–12 reps, rest 75 s'),
          ex('0699', '3 sets × 8–10 reps, rest 60 s'),
          ex('1771', '3 sets × 10 reps, rest 60 s'),
          ex('3699', '3 sets × 20 reps, rest 45 s'),
        ],
      },
      {
        name: 'Back and core',
        exercises: [
          ex('1352', '4 sets × 12–15 reps, rest 60 s'),
          ex('3433', '3 sets × 20 reps, rest 45 s'),
          ex('3669', '3 sets × 12 reps each side, rest 45 s'),
          ex('3021', '3 sets × 12 reps, rest 45 s'),
          ex('0872', '3 sets × 12 reps, rest 45 s'),
        ],
      },
      {
        name: 'Legs and glutes',
        exercises: [
          ex('2368', '4 sets × 10–12 reps each leg, rest 75 s'),
          ex('3769', '3 sets × 12 reps each leg, rest 60 s'),
          ex('3645', '3 sets × 12 reps each leg, rest 60 s'),
          ex('0514', '3 sets × 12 reps, rest 60 s'),
          ex('1373', '4 sets × 20 reps, rest 45 s'),
        ],
      },
    ],
  },
  {
    id: 'home-strength',
    goal: 'get_stronger',
    place: 'home',
    name: 'Home strength',
    description:
      'Harder bodyweight moves for low reps, alternating A and B. When every set feels easy, slow it down or add reps.',
    days: [
      {
        name: 'Day A',
        exercises: [
          ex('0283', '5 sets × 5–8 reps, rest 2 min'),
          ex('1759', '4 sets × 5 reps each leg, rest 2 min'),
          ex('3433', '4 sets × 20 reps, rest 60 s'),
          ex('1387', '4 sets × 12 reps each leg, rest 60 s'),
        ],
      },
      {
        name: 'Day B',
        exercises: [
          ex('3294', '5 sets × 5 reps each side, rest 2 min'),
          ex('2368', '4 sets × 10 reps each leg, rest 90 s'),
          ex('3645', '4 sets × 10 reps each leg, rest 90 s'),
          ex('0464', '3 sets × 12 reps, rest 60 s'),
        ],
      },
    ],
  },
  {
    id: 'home-burn',
    goal: 'lose_weight',
    place: 'home',
    name: 'Home fat burn',
    description:
      'Three short circuits a week at home, no equipment. Little rest, so your heart rate stays up.',
    days: [
      {
        name: 'Full-body circuit',
        exercises: [
          ex('3223', '3 rounds × 20 reps, rest 30 s'),
          ex('0662', '3 rounds × 10 reps, rest 30 s'),
          ex('3470', '3 rounds × 10 reps each leg, rest 30 s'),
          ex('0630', '3 rounds × 30 reps, rest 30 s'),
          ex('1160', '3 rounds × 8 reps, rest 60 s'),
        ],
      },
      {
        name: 'Legs and cardio',
        exercises: [
          ex('0514', '3 rounds × 15 reps, rest 30 s'),
          ex('3361', '3 rounds × 20 reps, rest 30 s'),
          ex('3769', '3 rounds × 10 reps each leg, rest 30 s'),
          ex('3561', '3 rounds × 20 reps, rest 60 s'),
        ],
      },
      {
        name: 'Core burner',
        exercises: [
          ex('1471', '3 rounds × 8 reps, rest 30 s'),
          ex('0274', '3 rounds × 15 reps, rest 30 s'),
          ex('0687', '3 rounds × 20 reps, rest 30 s'),
          ex('0003', '3 rounds × 30 reps, rest 30 s'),
          ex('3699', '3 rounds × 20 reps, rest 60 s'),
        ],
      },
    ],
  },
  {
    id: 'home-basics',
    goal: 'stay_fit',
    place: 'home',
    name: 'Home basics',
    description:
      'A gentle start at home, no equipment. Two or three days a week, alternating A and B.',
    days: [
      {
        name: 'Day A',
        exercises: [
          ex('3211', '3 sets × 8–12 reps, rest 60 s'),
          ex('3013', '3 sets × 15 reps, rest 45 s'),
          ex('3470', '3 sets × 8 reps each leg, rest 60 s'),
          ex('0276', '3 sets × 10 reps, rest 45 s'),
        ],
      },
      {
        name: 'Day B',
        exercises: [
          ex('2368', '3 sets × 8 reps each leg, rest 60 s'),
          ex('1352', '3 sets × 12 reps, rest 45 s'),
          ex('3239', '3 sets × 16 reps, rest 45 s'),
          ex('1373', '3 sets × 15 reps, rest 45 s'),
          ex('0274', '3 sets × 12 reps, rest 45 s'),
        ],
      },
    ],
  },
]

export const getTemplate = (id: string) => templates.find((t) => t.id === id) ?? null
