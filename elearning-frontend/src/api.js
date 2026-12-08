const BASE = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export const getToken = () => { try { return localStorage.getItem('token') } catch { return null } }
export const setToken = t => {
  try { t ? localStorage.setItem('token', t) : localStorage.removeItem('token') } catch {}
}

// One place for every request: adds the login token and turns errors into readable messages.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  const form = body instanceof FormData
  if (body && !form) headers['Content-Type'] = 'application/json'
  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body && (form ? body : JSON.stringify(body)) })
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong.'), { status: res.status })
  return data
}
