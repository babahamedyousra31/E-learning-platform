import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from './api'

// The public catalog (published courses), loaded from the API.
const Ctx = createContext(null)
export const useCatalog = () => useContext(Ctx)

export function CatalogProvider({ children }) {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refresh = useCallback(
    () => api('/courses').then(c => { setCourses(c); setError('') }).catch(e => setError(e.message)).finally(() => setLoading(false)),
    []
  )
  useEffect(() => { refresh() }, [refresh])

  return <Ctx.Provider value={{ courses, loading, error, refresh, find: id => courses.find(c => c.id === id) }}>{children}</Ctx.Provider>
}

export function ServerError() {
  const { error } = useCatalog()
  return error ? <div className="wrap"><p className="err" role="alert">{error}</p></div> : null
}
