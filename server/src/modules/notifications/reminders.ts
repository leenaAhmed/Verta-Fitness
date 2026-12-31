import { env } from '../../config/env.js'
import { claimReminder, listReminders } from './notifications.repository.js'
import { notify } from './push.js'

/*
 * Reminders go out twice a day, for everyone at once. Keep these hours in step
 * with the schedule in vercel.json and the text in NotificationsCard.tsx.
 */
const APP_TIMEZONE = 'Africa/Cairo'
const SLOTS: Record<number, 'morning' | 'evening'> = { 9: 'morning', 18: 'evening' }

const MESSAGES = {
  morning: { title: 'Good morning ☀️', body: 'It’s a training day. Your workout is ready when you are.' },
  evening: { title: 'Time to train 💪', body: 'There is still time today. Even a short one counts.' },
}

function localTime(ms: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
  }).formatToParts(ms)
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  const day = `${get('year')}-${get('month')}-${get('day')}`
  return { day, weekday: new Date(`${day}T00:00:00Z`).getUTCDay(), hour: Number(get('hour')) }
}

export const slotAt = (ms: number) => SLOTS[localTime(ms, APP_TIMEZONE).hour] ?? null

/** Sends the reminders of the hour that `atMs` is in. Safe to run more than once. */
export async function sendDueReminders(atMs = Date.now()) {
  const slot = slotAt(atMs)
  if (!env.vapid || !slot) return 0
  const sent = await Promise.all(
    (await listReminders()).map(async (r) => {
      const { day, weekday } = localTime(atMs, r.timezone)
      if (r.reminderTime !== 'both' && r.reminderTime !== slot) return false
      if (!r.reminderDays.includes(weekday)) return false
      if (r.lastWorkoutMs > 0 && localTime(r.lastWorkoutMs, r.timezone).day === day) return false
      if (!(await claimReminder(r.userId, `${day} ${slot}`))) return false
      return (await notify(r.userId, { ...MESSAGES[slot], url: '/', tag: 'reminder' }, 3 * 60 * 60)) > 0
    }),
  )
  return sent.filter(Boolean).length
}
