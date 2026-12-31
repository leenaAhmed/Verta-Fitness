import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { profileApi } from '../api/endpoints'
import { HeightRuler, WeightRuler } from '../components/BodyRulers'
import { ChoiceGroup, FormError } from '../components/FormBits'
import { useAuth, useUser } from '../hooks/useAuth'
import type { Gender, Goal } from '../types'
import { GENDERS, GOALS } from '../utils/format'

const STEPS = ['About you', 'Your height', 'Your weight', 'Your goal']

// Where the rulers start, so there is less to slide.
const START = { female: { heightCm: 163, weightKg: 65 }, male: { heightCm: 175, weightKg: 78 } }

export default function Onboarding() {
  const user = useUser()
  const { setUser, logout } = useAuth()
  const navigate = useNavigate()

  const [step, setStep] = useState(0)
  const [gender, setGender] = useState<Gender | null>(user.gender)
  const [height, setHeight] = useState(user.heightCm)
  const [weight, setWeight] = useState(user.weightKg)
  const [goal, setGoal] = useState<Goal | null>(user.goal)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const start = START[gender ?? 'female']
  const heightCm = height ?? start.heightCm
  const weightKg = weight ?? start.weightKg
  const canContinue = step === 0 ? gender !== null : step < 3 || goal !== null

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (step < STEPS.length - 1) {
      setStep(step + 1)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const updated = await profileApi.update({
        name: user.name,
        gender: gender!,
        heightCm,
        weightKg,
        goal: goal!,
      })
      setUser(updated)
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="card onboarding stack" onSubmit={submit} style={{ width: '100%' }}>
        <div>
          <div className="steps" aria-hidden>
            {STEPS.map((s, i) => (
              <i key={s} className={i <= step ? 'done' : ''} />
            ))}
          </div>
          <p className="muted small">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>
          <h2 style={{ marginTop: 4 }}>
            {step === 0 && `Welcome, ${user.name}! Let's set up your profile`}
            {step === 1 && 'How tall are you?'}
            {step === 2 && 'How much do you weigh?'}
            {step === 3 && 'What is your main goal?'}
          </h2>
        </div>

        <FormError message={error} />

        {step === 0 && (
          <ChoiceGroup label="Gender" value={gender} options={GENDERS} onChange={setGender} />
        )}

        {step === 1 && <HeightRuler value={heightCm} onChange={setHeight} />}
        {step === 2 && <WeightRuler value={weightKg} onChange={setWeight} />}

        {step === 3 && (
          <ChoiceGroup label="Main goal" value={goal} options={GOALS} onChange={setGoal} />
        )}

        <div className="spread">
          {step > 0 ? (
            <button type="button" className="btn btn-secondary" onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={() => logout()}>
              Sign out
            </button>
          )}
          <button className="btn" disabled={!canContinue || busy}>
            {step < STEPS.length - 1 ? 'Continue' : busy ? 'Saving…' : 'Finish'}
          </button>
        </div>
      </form>
    </div>
  )
}
