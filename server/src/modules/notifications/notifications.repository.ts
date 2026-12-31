import type { Row } from '@libsql/client'
import { all, db, first, now } from '../../lib/db.js'

const MAX_DEVICES = 10

export interface Subscription {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export const REMINDER_TIMES = ['morning', 'evening', 'both'] as const
export type ReminderTime = (typeof REMINDER_TIMES)[number]

export interface Settings {
  /** Cheers, friends joining and friends finishing a workout. */
  friends: boolean
  reminder: boolean
  /** 0 = Sunday … 6 = Saturday */
  reminderDays: number[]
  reminderTime: ReminderTime
  /** Decides which day it is for this person. */
  timezone: string
}

const DEFAULTS: Settings = {
  friends: true,
  reminder: false,
  reminderDays: [0, 2, 4],
  reminderTime: 'evening',
  timezone: 'UTC',
}

const toSettings = (r: Row): Settings => ({
  friends: Number(r.friends) === 1,
  reminder: Number(r.reminder) === 1,
  reminderDays: String(r.reminder_days).split(',').filter(Boolean).map(Number),
  reminderTime: REMINDER_TIMES.find((t) => t === r.reminder_time) ?? DEFAULTS.reminderTime,
  timezone: String(r.timezone),
})

export const getSettings = async (userId: string) =>
  (await first({ sql: 'SELECT * FROM notification_settings WHERE user_id = ?', args: [userId] }, toSettings)) ?? DEFAULTS

export async function saveSettings(userId: string, s: Settings) {
  await db.execute({
    sql: `INSERT INTO notification_settings (user_id, friends, reminder, reminder_days, reminder_time, timezone)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT (user_id) DO UPDATE SET friends = excluded.friends, reminder = excluded.reminder,
            reminder_days = excluded.reminder_days, reminder_time = excluded.reminder_time, timezone = excluded.timezone`,
    args: [userId, s.friends ? 1 : 0, s.reminder ? 1 : 0, s.reminderDays.join(','), s.reminderTime, s.timezone],
  })
}

/** A device belongs to whoever signed in on it last. */
export async function saveSubscription(userId: string, s: Subscription) {
  await db.batch(
    [
      {
        sql: `INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth, created_at) VALUES (?, ?, ?, ?, ?)
              ON CONFLICT (endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`,
        args: [s.endpoint, userId, s.keys.p256dh, s.keys.auth, now()],
      },
      {
        sql: `DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint <> ? AND endpoint NOT IN
                (SELECT endpoint FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT ?)`,
        args: [userId, s.endpoint, userId, MAX_DEVICES],
      },
    ],
    'write',
  )
}

export async function removeSubscription(endpoint: string, userId?: string) {
  await db.execute({
    sql: `DELETE FROM push_subscriptions WHERE endpoint = ?${userId ? ' AND user_id = ?' : ''}`,
    args: userId ? [endpoint, userId] : [endpoint],
  })
}

export const listSubscriptions = (userId: string) =>
  all({ sql: 'SELECT * FROM push_subscriptions WHERE user_id = ?', args: [userId] }, (r): Subscription => ({
    endpoint: String(r.endpoint),
    keys: { p256dh: String(r.p256dh), auth: String(r.auth) },
  }))

/** The other people in the user's running challenges, each with one challenge they share. */
export const activeChallengeFriends = (userId: string) =>
  all(
    {
      sql: `SELECT other.user_id, c.id, c.name FROM challenge_members me
            JOIN challenges c ON c.id = me.challenge_id AND c.starts_at <= ? AND c.ends_at > ?
            JOIN challenge_members other ON other.challenge_id = c.id AND other.user_id <> me.user_id
            WHERE me.user_id = ? GROUP BY other.user_id`,
      args: [now(), now(), userId],
    },
    (r) => ({ userId: String(r.user_id), challengeId: String(r.id), challengeName: String(r.name) }),
  )

/** Everyone with a reminder on and a device to send it to. */
export const listReminders = () =>
  all(
    `SELECT s.*, (SELECT MAX(finished_at) FROM workouts w WHERE w.user_id = s.user_id) AS last_workout
     FROM notification_settings s
     WHERE s.reminder = 1 AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = s.user_id)`,
    (r) => ({
      ...toSettings(r),
      userId: String(r.user_id),
      lastWorkoutMs: r.last_workout ? Date.parse(String(r.last_workout)) : 0,
    }),
  )

/** True for only one caller per user and slot ("2026-12-31 evening"), so overlapping runs can't remind twice. */
export async function claimReminder(userId: string, slot: string) {
  const result = await db.execute({
    sql: 'UPDATE notification_settings SET last_reminder_day = ? WHERE user_id = ? AND last_reminder_day IS NOT ?',
    args: [slot, userId, slot],
  })
  return result.rowsAffected > 0
}
