import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { me as fetchMe } from '../services/auth.js'

const AuthContext = createContext(null)

function readUser() {
  try {
    const raw = localStorage.getItem('rozwork_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)
  const [loading, setLoading] = useState(Boolean(readUser()))
  const [initialising, setInitialising] = useState(Boolean(readUser()))

  const storeAuth = useCallback((resp) => {
    const token = resp?.token || resp?.data?.token
    const u = resp?.user || resp?.data?.user || resp
    if (token) {
      try {
        localStorage.setItem('rozwork_token', token)
      } catch {
        /* ignore */
      }
    }
    if (u && u._id !== undefined) {
      try {
        localStorage.setItem('rozwork_user', JSON.stringify(u))
      } catch {
        /* ignore */
      }
      setUser(u)
    }
    setLoading(false)
    setInitialising(false)
  }, [])

  // login/register both accept the raw auth response {token, user}
  const loginAsUser = useCallback(
    (resp) => {
      storeAuth(resp)
    },
    [storeAuth],
  )

  const logout = useCallback(() => {
    try {
      localStorage.removeItem('rozwork_token')
      localStorage.removeItem('rozwork_user')
    } catch {
      /* ignore */
    }
    setUser(null)
    setLoading(false)
    setInitialising(false)
  }, [])

  // Auto-load /api/auth/me on mount if a token exists
  useEffect(() => {
    const token = localStorage.getItem('rozwork_token')
    if (!token) {
      // A cached user without a token is a stale state — drop it, but never
      // leave `initialising` true or ProtectedRoute spins forever.
      try {
        localStorage.removeItem('rozwork_user')
      } catch {
        /* ignore */
      }
      setUser(null)
      setLoading(false)
      setInitialising(false)
      return
    }
    setLoading(true)
    fetchMe()
      .then((resp) => {
        const u = resp?.user || resp?.data?.user || resp
        if (u && u._id) {
          try {
            localStorage.setItem('rozwork_user', JSON.stringify(u))
          } catch {
            /* ignore */
          }
          setUser(u)
        }
      })
      .catch(() => {
        try {
          localStorage.removeItem('rozwork_token')
          localStorage.removeItem('rozwork_user')
        } catch {
          /* ignore */
        }
        setUser(null)
      })
      .finally(() => {
        setLoading(false)
        setInitialising(false)
      })
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        initialising,
        loginAsUser,
        logout,
        storeAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}