import { sendNotification } from 'web-push'
import { env } from '../../config/env.js'
import { getSettings, listSubscriptions, removeSubscription, type Subscription } from './notifications.repository.js'

export interface Message {
  title: string
  body: string
  /** Page of the app to open, e.g. "/challenges/…". */
  url: string
  /** A newer message with the same tag replaces the older one. */
  tag: string
}

const HOUR_S = 60 * 60
const SEND_TIMEOUT_MS = 4000

/*
 * The address comes from the browser, and the server sends requests to it, so
 * only the real push services of Apple, Google, Mozilla and Microsoft are allowed.
 */
const PUSH_HOSTS = [/\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/]

export function isPushService(endpoint: string) {
  if (!URL.canParse(endpoint)) return false
  const url = new URL(endpoint)
  return url.protocol === 'https:' && url.port === '' && PUSH_HOSTS.some((h) => h.test(url.hostname))
}

async function sendTo(subscription: Subscription, message: Message, ttlSeconds: number) {
  if (!env.vapid) return false
  try {
    await sendNotification(subscription, JSON.stringify(message), {
      vapidDetails: env.vapid,
      TTL: ttlSeconds,
      timeout: SEND_TIMEOUT_MS,
    })
    return true
  } catch (err) {
    const status = (err as { statusCode?: number }).statusCode
    // The app was removed or notifications were turned off in the phone's settings.
    if (status === 404 || status === 410) await removeSubscription(subscription.endpoint)
    else console.warn(`[push] not delivered: ${status ?? (err as Error).message}`)
    return false
  }
}

/**
 * Sends to all of the user's devices and returns how many got it. Never throws:
 * a notification must not break the action that caused it.
 */
export async function notify(userId: string, message: Message, ttlSeconds = 12 * HOUR_S) {
  if (!env.vapid) return 0
  try {
    const subscriptions = await listSubscriptions(userId)
    const sent = await Promise.all(subscriptions.map((s) => sendTo(s, message, ttlSeconds)))
    return sent.filter(Boolean).length
  } catch (err) {
    console.error('[push]', err)
    return 0
  }
}

/** For news about friends, which can be turned off on its own. */
export async function notifyAboutFriend(userId: string, message: Message) {
  if (!env.vapid) return
  try {
    if ((await getSettings(userId)).friends) await notify(userId, message)
  } catch (err) {
    console.error('[push]', err)
  }
}
