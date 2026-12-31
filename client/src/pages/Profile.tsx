import { useState } from 'react'
import { Link } from 'react-router-dom'
import { profileApi } from '../api/endpoints'
import Avatar from '../components/challenges/Avatar'
import { ChevronRightIcon, PencilIcon, TargetIcon, UserIcon, UsersIcon } from '../components/icons'
import NotificationsCard from '../components/NotificationsCard'
import ProfileEditor, { type ProfileField } from '../components/ProfileEditor'
import WeightModal from '../components/WeightModal'
import { useApi } from '../hooks/useApi'
import { useAuth, useUser } from '../hooks/useAuth'
import { ask } from '../utils/dialogs'
import { GENDERS, formatDate, formatNumber, goalLabel } from '../utils/format'

const RECENT_WEIGHTS = 4

export default function Profile() {
  const user = useUser()
  const { logout } = useAuth()
  const weights = useApi(profileApi.weights)
  const [editing, setEditing] = useState<ProfileField | null>(null)
  const [weighing, setWeighing] = useState(false)

  const log = weights.data ?? []
  const recent = log.map((w, i) => ({ ...w, change: i ? w.weightKg - log[i - 1].weightKg : 0 })).slice(-RECENT_WEIGHTS).reverse()

  const details = [
    { field: 'name', icon: <UserIcon />, label: 'Name', value: user.name },
    { field: 'gender', icon: <UsersIcon />, label: 'Gender', value: GENDERS.find((g) => g.value === user.gender)?.label },
    { field: 'goal', icon: <TargetIcon />, label: 'Main goal', value: goalLabel(user.goal) },
  ] as const

  async function signOut() {
    const choice = await ask({
      title: 'Sign out?',
      message: user.isDemo
        ? 'You can’t come back to this demo account after signing out.'
        : 'Your workouts are saved. Notifications stop on this device until you turn them on again.',
      actions: [{ value: 'yes', label: 'Sign out', destructive: true }],
      cancelLabel: 'Stay',
    })
    if (choice) await logout()
  }

  return (
    <section className="stack profile">
      <div className="page-hero profile-hero">
        <Avatar name={user.name} id={user.id} />
        <h1>{user.name}</h1>
        <p className="page-hero-sub">
          {user.isDemo ? 'Demo account, deleted after a day' : `Training since ${formatDate(user.createdAt)}`}
        </p>
      </div>

      <div className="tiles">
        <button type="button" className="card tile" onClick={() => setWeighing(true)}>
          <span className="label">Weight</span>
          <span className="value">
            {formatNumber(user.weightKg ?? 0)}
            <small>kg</small>
          </span>
          <span className="delta">
            <PencilIcon /> Update
          </span>
        </button>
        <button type="button" className="card tile" onClick={() => setEditing('heightCm')}>
          <span className="label">Height</span>
          <span className="value">
            {formatNumber(user.heightCm ?? 0)}
            <small>cm</small>
          </span>
          <span className="delta">
            <PencilIcon /> Edit
          </span>
        </button>
      </div>

      <div className="card settings">
        {details.map((d) => (
          <button key={d.field} type="button" className="settings-row" onClick={() => setEditing(d.field)}>
            <span className="settings-icon">{d.icon}</span>
            <span>{d.label}</span>
            <strong className="truncate">{d.value}</strong>
            <ChevronRightIcon className="chev" />
          </button>
        ))}
      </div>

      {recent.length > 0 && (
        <div className="card">
          <div className="card-title">
            <h3>Weight history</h3>
            <Link to="/analytics" className="small">
              See chart
            </Link>
          </div>
          <div className="list-rows">
            {recent.map((w) => (
              <div key={w.loggedAt}>
                <span className="muted">{formatDate(w.loggedAt)}</span>
                <span>
                  {Math.abs(w.change) >= 0.05 && (
                    <span className="muted small">
                      {w.change > 0 ? '+' : '−'}
                      {formatNumber(Math.abs(w.change))}{' '}
                    </span>
                  )}
                  <strong>{formatNumber(w.weightKg)} kg</strong>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <NotificationsCard />

      <div className="card stack-sm">
        <h3>Account</h3>
        {!user.isDemo && <p className="muted small profile-email">{user.email}</p>}
        <button type="button" className="btn btn-danger btn-block" onClick={signOut}>
          Sign out
        </button>
      </div>

      <div className="profile-credits muted small">
        <p>
          Exercise images and animations ©{' '}
          <a href="https://gymvisual.com/" target="_blank" rel="noreferrer">
            Gym visual
          </a>
        </p>
        <p>
          Exercise names and instructions:{' '}
          <a href="https://github.com/hasaneyldrm/exercises-dataset" target="_blank" rel="noreferrer">
            exercises-dataset
          </a>{' '}
          © Hasan Emir Yıldırım, MIT License
        </p>
      </div>

      <ProfileEditor field={editing} onClose={() => setEditing(null)} />
      <WeightModal open={weighing} onClose={() => setWeighing(false)} onLogged={weights.reload} />
    </section>
  )
}
