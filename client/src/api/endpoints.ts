import { api } from './client'
import type {
  Challenge,
  ChallengeInput,
  ChallengeInvite,
  Exercise,
  ExerciseFilters,
  ExerciseHistory,
  FinishedWorkout,
  Lift,
  LiftLoad,
  LoggedSet,
  NotificationSettings,
  ExerciseSummary,
  Goal,
  Program,
  ProgramInput,
  ProgramTemplate,
  ProfileInput,
  Stats,
  User,
  WeightLog,
} from '../types'

export const authApi = {
  me: () => api.get<User>('/auth/me'),
  login: (email: string, password: string) => api.post<User>('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    api.post<User>('/auth/register', { name, email, password }),
  demo: () => api.post<User>('/auth/demo'),
  logout: () => api.post<void>('/auth/logout'),
}

export const profileApi = {
  update: (input: ProfileInput) => api.put<User>('/profile', input),
  weights: () => api.get<WeightLog[]>('/profile/weight'),
  logWeight: (weightKg: number) => api.post<User>('/profile/weight', { weightKg }),
}

export interface ExerciseQuery {
  q?: string
  bodyPart?: string
  equipment?: string
  target?: string
  limit?: number
  offset?: number
}

export const exercisesApi = {
  list: (query: ExerciseQuery) =>
    api.get<{ total: number; items: ExerciseSummary[]; attribution: string }>(
      '/exercises',
      { ...query },
    ),
  filters: () => api.get<ExerciseFilters>('/exercises/filters'),
  get: (id: string) => api.get<Exercise>(`/exercises/${encodeURIComponent(id)}`),
}

export const programsApi = {
  list: () => api.get<Program[]>('/programs'),
  get: (id: string) => api.get<Program>(`/programs/${id}`),
  create: (input: ProgramInput) => api.post<Program>('/programs', input),
  update: (id: string, input: ProgramInput) => api.put<Program>(`/programs/${id}`, input),
  remove: (id: string) => api.delete(`/programs/${id}`),
  templates: (goal?: Goal) => api.get<ProgramTemplate[]>('/programs/templates', { goal }),
  useTemplate: (templateId: string) => api.post<Program>(`/programs/from-template/${templateId}`),
}

export const workoutsApi = {
  /** The summary of a workout finished earlier. */
  get: (id: string) => api.get<FinishedWorkout>(`/workouts/${id}`),
  /** Finish times of workouts in a year (used for the year grid). */
  days: (year: number) => api.get<string[]>('/workouts/days', { year }),
  history: (exerciseIds: string[]) =>
    api.get<Record<string, ExerciseHistory>>('/workouts/history', { exerciseIds: exerciseIds.join(',') }),
  finish: (input: {
    programId: string
    dayId: string
    startedAt: string
    finishedAt: string
    exercises: { exerciseId: string; sets: LoggedSet[]; note?: string }[]
  }) => api.post<FinishedWorkout>('/workouts', input),
}

export const challengesApi = {
  list: () => api.get<Challenge[]>('/challenges'),
  get: (id: string) => api.get<Challenge>(`/challenges/${id}`),
  create: (input: ChallengeInput) => api.post<Challenge>('/challenges', input),
  /** What an invite code leads to. Works signed out. */
  invite: (code: string) => api.get<ChallengeInvite>(`/challenges/invite/${encodeURIComponent(code)}`),
  join: (code: string) => api.post<Challenge>('/challenges/join', { code }),
  cheer: (id: string, userId: string) => api.post<Challenge>(`/challenges/${id}/cheers`, { userId }),
  removeMember: (id: string, userId: string) => api.delete(`/challenges/${id}/members/${userId}`),
  remove: (id: string) => api.delete(`/challenges/${id}`),
}

export const notificationsApi = {
  get: () => api.get<{ publicKey: string | null; settings: NotificationSettings }>('/notifications'),
  save: (settings: NotificationSettings) => api.put<NotificationSettings>('/notifications', settings),
  addDevice: (device: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
    api.post<void>('/notifications/devices', device),
  removeDevice: (endpoint: string) => api.post<void>('/notifications/devices/remove', { endpoint }),
  test: () => api.post<void>('/notifications/test'),
}

export const statsApi = {
  get: () => api.get<Stats>('/stats'),
  lifts: () => api.get<Lift[]>('/stats/lifts'),
  load: (exerciseId: string, year: number) => api.get<LiftLoad>('/stats/load', { exerciseId, year }),
}
