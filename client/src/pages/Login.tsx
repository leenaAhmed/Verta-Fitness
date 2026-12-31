import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { FormError } from '../components/FormBits'
import Brand from '../components/Brand'
import { useAuth } from '../hooks/useAuth'

export default function Login() {
  const { login, startDemo } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'login' | 'demo' | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy('login')
    setError(null)
    try {
      await login(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? '/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(null)
    }
  }

  async function openDemo() {
    setBusy('demo')
    setError(null)
    try {
      await startDemo()
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(null)
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card stack" onSubmit={submit}>
        <div>
          <span className="brand">
            <Brand />
          </span>
          <h2>Sign in to your account</h2>
        </div>
        <FormError message={error} />
        <label className="field">
          <span>Email</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="btn btn-block" disabled={busy !== null}>
          {busy === 'login' ? 'Signing in…' : 'Sign in'}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-block"
          disabled={busy !== null}
          onClick={openDemo}
        >
          {busy === 'demo' ? 'Preparing your demo…' : 'Try the demo'}
        </button>
        <p className="muted small" style={{ textAlign: 'center' }}>
          No sign-up. Opens a sample account with months of workouts.
        </p>
        <p className="auth-switch">
          New here? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  )
}
