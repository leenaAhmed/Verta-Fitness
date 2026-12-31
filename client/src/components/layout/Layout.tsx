import { Link, Navigate, NavLink, Outlet } from 'react-router-dom'
import { useUser } from '../../hooks/useAuth'
import Brand from '../Brand'
import { ChartIcon, DumbbellIcon, GridIcon, UserIcon, UsersIcon } from '../icons'
import { pendingInvite } from '../../utils/challenges'
import MiniWorkout from './MiniWorkout'

const links = [
  { to: '/', label: 'Training', icon: DumbbellIcon, end: true },
  { to: '/exercises', label: 'Exercises', icon: GridIcon },
  { to: '/challenges', label: 'Challenges', icon: UsersIcon },
  { to: '/analytics', label: 'Analytics', icon: ChartIcon },
  { to: '/profile', label: 'Profile', icon: UserIcon },
]

function NavLinks() {
  return links.map(({ to, label, icon: Icon, end }) => (
    <NavLink key={to} to={to} end={end}>
      <Icon />
      {label}
    </NavLink>
  ))
}

export default function Layout() {
  const user = useUser()

  // Signed up or in from an invite link: carry on where they left off.
  const invite = pendingInvite.get()
  if (invite) return <Navigate to={`/join/${encodeURIComponent(invite)}`} replace />

  return (
    <>
      {/* desktop */}
      <header className="topbar">
        <Link to="/" className="brand">
          <Brand />
        </Link>
        <nav className="topnav" aria-label="Main">
          <NavLinks />
        </nav>
        <span className="topbar-user">{user.name}</span>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <MiniWorkout />

      {/* phone: floating tab bar */}
      <nav className="tabbar" aria-label="Main">
        <NavLinks />
      </nav>
    </>
  )
}
