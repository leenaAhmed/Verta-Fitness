// Shows notifications while the app is closed. It does not cache anything.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let message = {}
  try {
    message = event.data.json()
  } catch {
    // iPhone requires every push to show something
  }
  event.waitUntil(
    self.registration.showNotification(message.title || 'Vertéa', {
      body: message.body || '',
      icon: '/icons/icon-192.png',
      tag: message.tag,
      data: { url: message.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = event.notification.data?.url || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows[0]
      if (!open) return self.clients.openWindow(url)
      open.postMessage({ type: 'open', url })
      return open.focus()
    }),
  )
})
