import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import type { Program } from '../types'
import { activeWorkout, startWorkout } from '../utils/activeWorkout'
import { ask } from '../utils/dialogs'
import { useUser } from './useAuth'

/** Starts (or resumes) a workout for a program day and opens workout mode. */
export function useStartWorkout() {
  const user = useUser()
  const navigate = useNavigate()
  const [startingDay, setStartingDay] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function start(program: Program, dayId: string) {
    const current = activeWorkout.get()
    if (current) {
      if (current.programId === program.id && current.dayId === dayId) {
        navigate('/workout')
        return
      }
      const day = program.days.find((d) => d.id === dayId)
      const choice = await ask({
        title: 'You have a workout in progress',
        message: `${current.dayName} isn’t finished yet. Starting ${day?.name ?? 'this day'} discards what you logged in it.`,
        actions: [
          { value: 'resume', label: 'Resume my workout' },
          { value: 'start', label: 'Discard it and start new', destructive: true },
        ],
      })
      if (choice === 'resume') navigate('/workout')
      if (choice !== 'start') return
    }
    setStartingDay(dayId)
    setError(null)
    try {
      await startWorkout(user.id, program, dayId)
      navigate('/workout')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setStartingDay(null)
    }
  }

  return { start, startingDay, error }
}
