import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError } from '../api/client'
import { authApi } from '../api/endpoints'
import type { User } from '../types'
import { activeWorkout } from '../utils/activeWorkout'
import { disablePush } from '../utils/push'
import { AuthContext } from './authState'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    authApi
      .me()
      .then(setUserState)
      .catch((err) => {
        if (!(err instanceof ApiError && err.status === 401)) console.error(err)
        setUserState(null)
      })
  }, [])

  const userId = user?.id
  useEffect(() => {
    if (userId) activeWorkout.keepOnlyFor(userId)
  }, [userId])

  const login = useCallback(async (email: string, password: string) => {
    const u = await authApi.login(email, password)
    setUserState(u)
    return u
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    const u = await authApi.register(name, email, password)
    setUserState(u)
    return u
  }, [])

  const startDemo = useCallback(async () => {
    const u = await authApi.demo()
    setUserState(u)
    return u
  }, [])

  const logout = useCallback(async () => {
    // This device stops getting the notifications of whoever just left.
    await disablePush().catch(() => {})
    await authApi.logout()
    setUserState(null)
  }, [])

  const value = useMemo(
    () => ({ user, login, register, startDemo, logout, setUser: setUserState as (u: User) => void }),
    [user, login, register, startDemo, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
