import { randomInt, randomUUID } from 'node:crypto'
import type { Row } from '@libsql/client'
import { all, db, first, now } from '../../lib/db.js'

export const METRICS = ['gym_days', 'minutes', 'volume'] as const
export type Metric = (typeof METRICS)[number]

export const MAX_MEMBERS = 20
export const MAX_CHALLENGES = 20

const DAY_MS = 24 * 60 * 60 * 1000
// No 0/O, 1/I/L: the code is also read out loud and typed by hand.
const CODE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'
const CODE_LENGTH = 8

const newCode = () =>
  Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('')

const toChallenge = (r: Row) => ({
  id: String(r.id),
  ownerId: String(r.owner_id),
  name: String(r.name),
  metric: String(r.metric) as Metric,
  target: Number(r.target),
  startsAt: String(r.starts_at),
  endsAt: String(r.ends_at),
  code: String(r.code),
})
type ChallengeRow = ReturnType<typeof toChallenge>

/** Days are counted from the start, which is midnight where the challenge was created. */
const dayOf = (c: Pick<ChallengeRow, 'startsAt'>, ms: number) => Math.floor((ms - Date.parse(c.startsAt)) / DAY_MS)

interface WorkoutRow {
  startedMs: number
  finishedMs: number
  volumeKg: number
}

function progressOf(c: ChallengeRow, workouts: WorkoutRow[]) {
  if (c.metric === 'gym_days') return new Set(workouts.map((w) => dayOf(c, w.finishedMs))).size
  if (c.metric === 'minutes') {
    return Math.round(workouts.reduce((sum, w) => sum + Math.max(0, w.finishedMs - w.startedMs), 0) / 60_000)
  }
  return Math.round(workouts.reduce((sum, w) => sum + w.volumeKg, 0))
}

/**
 * The user's challenges (or one of them) with everyone's progress, best first.
 * Members only ever see each other's name and progress in the challenge.
 */
async function loadChallenges(userId: string, id?: string) {
  const mine = `IN (SELECT challenge_id FROM challenge_members WHERE user_id = ?${id ? ' AND challenge_id = ?' : ''})`
  const args = id ? [userId, id] : [userId]
  const [challenges, members, workouts, cheers] = await Promise.all([
    all({ sql: `SELECT * FROM challenges WHERE id ${mine} ORDER BY ends_at DESC`, args }, toChallenge),
    all(
      {
        sql: `SELECT m.challenge_id, m.user_id, u.name FROM challenge_members m
              JOIN users u ON u.id = m.user_id
              WHERE m.challenge_id ${mine} ORDER BY m.joined_at`,
        args,
      },
      (r) => ({ challengeId: String(r.challenge_id), userId: String(r.user_id), name: String(r.name) }),
    ),
    all(
      {
        sql: `SELECT m.challenge_id, m.user_id, w.started_at, w.finished_at,
                (SELECT SUM(s.weight_kg * s.reps) FROM workout_sets s WHERE s.workout_id = w.id) AS volume
              FROM challenge_members m
              JOIN challenges c ON c.id = m.challenge_id
              JOIN workouts w ON w.user_id = m.user_id AND w.finished_at >= c.starts_at AND w.finished_at < c.ends_at
              WHERE m.challenge_id ${mine}`,
        args,
      },
      (r) => ({
        challengeId: String(r.challenge_id),
        userId: String(r.user_id),
        startedMs: Date.parse(String(r.started_at)),
        finishedMs: Date.parse(String(r.finished_at)),
        volumeKg: Number(r.volume ?? 0),
      }),
    ),
    all({ sql: `SELECT * FROM challenge_cheers WHERE challenge_id ${mine}`, args }, (r) => ({
      challengeId: String(r.challenge_id),
      fromId: String(r.from_id),
      toId: String(r.to_id),
      day: Number(r.day),
    })),
  ])

  const nowMs = Date.now()
  return challenges.map((c) => {
    const today = dayOf(c, nowMs)
    return {
      ...c,
      members: members
        .filter((m) => m.challengeId === c.id)
        .map((m) => {
          const own = workouts.filter((w) => w.challengeId === c.id && w.userId === m.userId)
          const received = cheers.filter((x) => x.challengeId === c.id && x.toId === m.userId)
          return {
            userId: m.userId,
            name: m.name,
            progress: progressOf(c, own),
            trainedToday: own.some((w) => dayOf(c, w.finishedMs) === today),
            cheers: received.length,
            cheeredByMe: received.some((x) => x.fromId === userId && x.day === today),
          }
        })
        .sort((a, b) => b.progress - a.progress),
    }
  })
}

export const listChallenges = (userId: string) => loadChallenges(userId)

/** Null when it does not exist or the user is not in it. */
export async function getChallenge(userId: string, id: string) {
  const [challenge] = await loadChallenges(userId, id)
  return challenge ?? null
}

export const countMemberships = async (userId: string) =>
  (await first({ sql: 'SELECT COUNT(*) AS n FROM challenge_members WHERE user_id = ?', args: [userId] }, (r) =>
    Number(r.n),
  )) ?? 0

export async function createChallenge(
  userId: string,
  input: { name: string; metric: Metric; target: number; days: number; startsAt: string },
) {
  const id = randomUUID()
  const startsAt = new Date(input.startsAt)
  const endsAt = new Date(startsAt.getTime() + input.days * DAY_MS)
  await db.batch(
    [
      {
        sql: `INSERT INTO challenges (id, owner_id, name, metric, target, starts_at, ends_at, code, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          userId,
          input.name,
          input.metric,
          input.target,
          startsAt.toISOString(),
          endsAt.toISOString(),
          newCode(),
          now(),
        ],
      },
      {
        sql: 'INSERT INTO challenge_members (challenge_id, user_id, joined_at) VALUES (?, ?, ?)',
        args: [id, userId, now()],
      },
    ],
    'write',
  )
  return id
}

/** What an invite shows before joining. */
export const findByCode = (code: string) =>
  first(
    {
      sql: `SELECT c.*, u.name AS owner_name,
              (SELECT COUNT(*) FROM challenge_members m WHERE m.challenge_id = c.id) AS member_count
            FROM challenges c JOIN users u ON u.id = c.owner_id WHERE c.code = ?`,
      args: [code.toUpperCase()],
    },
    (r) => ({ ...toChallenge(r), ownerName: String(r.owner_name), memberCount: Number(r.member_count) }),
  )

/** False when the challenge is full. Joining again changes nothing. */
export async function addMember(challengeId: string, userId: string) {
  // One statement, so two people can't both take the last place.
  await db.execute({
    sql: `INSERT OR IGNORE INTO challenge_members (challenge_id, user_id, joined_at)
          SELECT ?, ?, ? WHERE (SELECT COUNT(*) FROM challenge_members WHERE challenge_id = ?) < ?`,
    args: [challengeId, userId, now(), challengeId, MAX_MEMBERS],
  })
  const member = await first(
    { sql: 'SELECT 1 FROM challenge_members WHERE challenge_id = ? AND user_id = ?', args: [challengeId, userId] },
    () => true,
  )
  return member === true
}

export async function removeMember(challengeId: string, userId: string) {
  await db.batch(
    [
      {
        sql: 'DELETE FROM challenge_cheers WHERE challenge_id = ? AND (from_id = ? OR to_id = ?)',
        args: [challengeId, userId, userId],
      },
      { sql: 'DELETE FROM challenge_members WHERE challenge_id = ? AND user_id = ?', args: [challengeId, userId] },
    ],
    'write',
  )
}

export async function deleteChallenge(id: string) {
  await db.batch(
    [
      { sql: 'DELETE FROM challenge_cheers WHERE challenge_id = ?', args: [id] },
      { sql: 'DELETE FROM challenge_members WHERE challenge_id = ?', args: [id] },
      { sql: 'DELETE FROM challenges WHERE id = ?', args: [id] },
    ],
    'write',
  )
}

/** One cheer per person per day; more taps change nothing. True when it is a new one. */
export async function addCheer(challenge: Pick<ChallengeRow, 'id' | 'startsAt'>, fromId: string, toId: string) {
  const result = await db.execute({
    sql: 'INSERT OR IGNORE INTO challenge_cheers (challenge_id, from_id, to_id, day) VALUES (?, ?, ?, ?)',
    args: [challenge.id, fromId, toId, dayOf(challenge, Date.now())],
  })
  return result.rowsAffected > 0
}
