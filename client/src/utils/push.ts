import { notificationsApi } from '../api/endpoints'

/** iPhone only allows notifications in an app that was added to the Home Screen. */
export function pushSupport(): 'ok' | 'install' | 'unsupported' {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'ok'
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isInstalled = matchMedia('(display-mode: standalone)').matches
  return isIos && !isInstalled ? 'install' : 'unsupported'
}

export async function currentSubscription() {
  if (pushSupport() !== 'ok' || Notification.permission !== 'granted') return null
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

const send = (s: PushSubscription) => {
  const { endpoint, keys } = s.toJSON()
  return notificationsApi.addDevice({ endpoint: endpoint!, keys: { p256dh: keys!.p256dh, auth: keys!.auth } })
}

/** Must be called straight from a tap: that is when the phone may ask for permission. */
export async function enablePush(publicKey: string): Promise<'on' | 'denied'> {
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  await navigator.serviceWorker.register('/sw.js')
  const { pushManager } = await navigator.serviceWorker.ready
  const options = { userVisibleOnly: true, applicationServerKey: publicKey }
  let subscription: PushSubscription
  try {
    subscription = await pushManager.subscribe(options)
  } catch (err) {
    // Left over from an older server key: replace it.
    const old = await pushManager.getSubscription()
    if (!old) throw err
    await old.unsubscribe()
    subscription = await pushManager.subscribe(options)
  }
  await send(subscription)
  return 'on'
}

export async function disablePush() {
  const subscription = await currentSubscription()
  if (!subscription) return
  await notificationsApi.removeDevice(subscription.endpoint)
  await subscription.unsubscribe()
}

/** Keeps the device linked to whoever is signed in. */
export async function syncPush() {
  const subscription = await currentSubscription()
  if (subscription) await send(subscription)
}
