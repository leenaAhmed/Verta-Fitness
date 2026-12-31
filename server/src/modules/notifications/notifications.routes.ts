import { Router } from 'express'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { HttpError, parse } from '../../lib/http.js'
import { currentUserId, requireAuth } from '../../middleware/auth.js'
import { REMINDER_TIMES, getSettings, removeSubscription, saveSettings, saveSubscription } from './notifications.repository.js'
import { isPushService, notify } from './push.js'

const isTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

const settingsSchema = z
  .object({
    friends: z.boolean(),
    reminder: z.boolean(),
    reminderDays: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .transform((days) => [...new Set(days)].sort()),
    reminderTime: z.enum(REMINDER_TIMES),
    timezone: z.string().max(60).refine(isTimezone, 'Unknown time zone'),
  })
  .refine((s) => !s.reminder || s.reminderDays.length > 0, 'Pick at least one day')

const base64url = (bytes: number) =>
  z.string().max(200).refine((v) => /^[\w-]+=*$/.test(v) && Buffer.from(v, 'base64url').length === bytes, 'Invalid key')

const subscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushService, 'Unknown push service'),
  keys: z.object({ p256dh: base64url(65), auth: base64url(16) }),
})

const router = Router()
router.use(requireAuth)

/** publicKey is null when the server has no push keys, so the app can hide the option. */
router.get('/', async (req, res) => {
  res.json({ publicKey: env.vapid?.publicKey ?? null, settings: await getSettings(currentUserId(req)) })
})

router.put('/', async (req, res) => {
  const settings = parse(settingsSchema, req.body)
  await saveSettings(currentUserId(req), settings)
  res.json(settings)
})

/** Turns notifications on for the device this is called from. */
router.post('/devices', async (req, res) => {
  await saveSubscription(currentUserId(req), parse(subscriptionSchema, req.body))
  res.status(204).end()
})

router.post('/devices/remove', async (req, res) => {
  const { endpoint } = parse(z.object({ endpoint: z.string().max(1000) }), req.body)
  await removeSubscription(endpoint, currentUserId(req))
  res.status(204).end()
})

router.post('/test', async (req, res) => {
  const devices = await notify(currentUserId(req), {
    title: 'Notifications are on 🎉',
    body: 'This is how Vertéa will reach you.',
    url: '/profile',
    tag: 'test',
  })
  if (!devices) throw new HttpError(502, 'The test could not be sent. Turn notifications off and on again.')
  res.status(204).end()
})

export default router
