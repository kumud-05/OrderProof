import { useCallback, useEffect, useMemo, useState } from 'react'
import api from '../services/api'
import AuthContext from './authContext'

const TOKEN_KEY = 'orderproof-token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(window.sessionStorage.getItem(TOKEN_KEY)),
  )

  const saveSession = useCallback(({ token, user: authenticatedUser }) => {
    window.sessionStorage.setItem(TOKEN_KEY, token)
    setUser(authenticatedUser)
  }, [])

  const login = useCallback(
    async (credentials) => {
      const { data } = await api.post('/auth/login', credentials)
      saveSession(data)
      return data.user
    },
    [saveSession],
  )

  const register = useCallback(
    async (details) => {
      const { data } = await api.post('/auth/register', details)
      saveSession(data)
      return data.user
    },
    [saveSession],
  )

  const logout = useCallback(() => {
    window.sessionStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  useEffect(() => {
    const token = window.sessionStorage.getItem(TOKEN_KEY)
    if (!token) return

    let active = true
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active) setUser(data.user)
      })
      .catch(() => {
        window.sessionStorage.removeItem(TOKEN_KEY)
        if (active) setUser(null)
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
