import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { syncPush } from '../utils/push'

/** Links this device to the signed-in user, and opens the right page when a notification is tapped. */
export default function PushBridge() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const userId = user?.id

  useEffect(() => {
    if (userId) syncPush().catch(() => {}) // tried again the next time the app opens
  }, [userId])

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'open' && typeof e.data.url === 'string') navigate(e.data.url)
    }
    navigator.serviceWorker.addEventListener('message', onMessage)
    return () => navigator.serviceWorker.removeEventListener('message', onMessage)
  }, [navigate])

  return null
}
