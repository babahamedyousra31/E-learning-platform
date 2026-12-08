import { createContext, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!getToken()) // false while we check a saved login

  useEffect(() => {
    if (!getToken()) return
    api('/auth/me')
      .then(setUser)
      .catch(e => { if (e.status === 401) setToken(null) })
      .finally(() => setReady(true))
  }, [])

  const enter = ({ token, user }) => { setToken(token); setUser(user) }
  const value = {
    user, ready,
    login: (email, password) => api('/auth/login', { method: 'POST', body: { email, password } }).then(enter),
    register: b => api('/auth/register', { method: 'POST', body: b }).then(enter),
    logout: () => { setToken(null); setUser(null) },
    saveProfile: p => api('/auth/me', { method: 'PUT', body: p }).then(setUser),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
