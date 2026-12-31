import { useEffect, useState } from 'react'
import { errorMessage } from '../api/client'
import { notificationsApi } from '../api/endpoints'
import { useApi } from '../hooks/useApi'
import type { NotificationSettings } from '../types'
import { toast } from '../utils/dialogs'
import { currentSubscription, disablePush, enablePush, pushSupport } from '../utils/push'
import Switch from './Switch'

const DAYS = [
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
]

const TIMES: { value: NotificationSettings['reminderTime']; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'evening', label: 'Evening' },
  { value: 'both', label: 'Both' },
]

export default function NotificationsCard() {
  const { data, setData, error } = useApi(notificationsApi.get)
  const [on, setOn] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const support = pushSupport()
  const blocked = support === 'ok' && Notification.permission === 'denied'

  useEffect(() => {
    currentSubscription()
      .then((s) => setOn(s !== null))
      .catch(() => setOn(false))
  }, [])

  if (error) return null
  if (!data || on === null || !data.publicKey) return null
  const { publicKey, settings } = data

  async function run(action: () => Promise<void>) {
    setBusy(true)
    try {
      await action()
    } catch (err) {
      toast(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggle = (next: boolean) =>
    run(async () => {
      if (!next) {
        await disablePush()
        setOn(false)
        return
      }
      if ((await enablePush(publicKey!)) === 'on') {
        setOn(true)
        toast('Notifications are on')
      } else toast('Notifications are blocked for Vertéa in your phone’s settings')
    })

  const save = (patch: Partial<NotificationSettings>) =>
    run(async () => {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone
      const saved = await notificationsApi.save({ ...settings, ...patch, timezone })
      setData({ publicKey, settings: saved })
    })

  function toggleDay(day: number) {
    const days = settings.reminderDays
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day]
    if (next.length) void save({ reminderDays: next })
    else toast('Keep at least one day, or turn the reminder off')
  }

  return (
    <div className="card stack" id="notifications">
      <div>
        <h3>Notifications</h3>
        {support === 'install' && (
          <p className="muted small">
            On iPhone, add Vertéa to your Home Screen first: Share → Add to Home Screen. Then open it from there and turn
            them on here.
          </p>
        )}
        {support === 'unsupported' && <p className="muted small">This browser doesn’t support notifications.</p>}
        {blocked && (
          <p className="muted small">They are blocked. Allow them for Vertéa in your phone’s settings, then come back.</p>
        )}
      </div>

      {support === 'ok' && !blocked && (
        <Switch label="On this device" checked={on} disabled={busy} onChange={toggle} />
      )}

      {on && !blocked && (
        <>
          <Switch
            label="Friends"
            hint="Cheers, new people in your challenges, and friends who just trained"
            checked={settings.friends}
            disabled={busy}
            onChange={(friends) => save({ friends })}
          />
          <Switch
            label="Workout reminder"
            hint="Skipped on days you already trained"
            checked={settings.reminder}
            disabled={busy}
            onChange={(reminder) => save({ reminder })}
          />
          {settings.reminder && (
            <>
              <div className="day-chips" role="group" aria-label="Reminder days">
                {DAYS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    className={`chip${settings.reminderDays.includes(d.value) ? ' on' : ''}`}
                    aria-pressed={settings.reminderDays.includes(d.value)}
                    disabled={busy}
                    onClick={() => toggleDay(d.value)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <div className="segmented" role="group" aria-label="Reminder time">
                {TIMES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    aria-pressed={settings.reminderTime === t.value}
                    disabled={busy}
                    onClick={() => save({ reminderTime: t.value })}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <p className="muted small">Morning is around 9 AM and evening around 6 PM, Cairo time.</p>
            </>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            disabled={busy}
            onClick={() => run(async () => { await notificationsApi.test(); toast('Test sent') })}
          >
            Send me a test
          </button>
        </>
      )}
    </div>
  )
}
