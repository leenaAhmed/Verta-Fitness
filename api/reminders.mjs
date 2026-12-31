// Private function run by Vercel Schedules twice a day (see vercel.json).
import { handleSchedule } from '@vercel/schedules'
import { initDb } from '../server/dist/lib/db.js'
import { sendDueReminders } from '../server/dist/modules/notifications/reminders.js'

const MAX_LATE_MS = 2 * 60 * 60 * 1000

await initDb()

export const POST = handleSchedule(async ({ scheduledAt }) => {
  // After an outage missed runs arrive all at once; an old reminder is no use.
  if (Date.now() - scheduledAt.getTime() > MAX_LATE_MS) return
  console.log(`[reminders] sent ${await sendDueReminders(scheduledAt.getTime())}`)
})
