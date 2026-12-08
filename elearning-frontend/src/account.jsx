import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useAuth } from './auth'

const safe = n => (n && n.startsWith('/') && !n.startsWith('//') ? n : '/courses') // only allow links inside the site

function Form({ signup }) {
  const { user, login, register } = useAuth()
  const [sp] = useSearchParams()
  const next = safe(sp.get('next'))
  const qs = sp.get('next') ? `?next=${encodeURIComponent(next)}` : ''
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'student' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={signup && user.role === 'instructor' ? '/teach' : next} replace />

  const ch = k => e => setF({ ...f, [k]: e.target.value })
  const submit = async e => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try { await (signup ? register(f) : login(f.email, f.password)) }
    catch (x) { setErr(x.message); setBusy(false) }
  }

  return (
    <div className="wrap page">
      <div className="authbox">
        <h1>{signup ? 'Create your account' : 'Log in'}</h1>
        <form className="form" onSubmit={submit}>
          {signup && <label>Full name<input value={f.name} onChange={ch('name')} required maxLength={80} autoComplete="name" /></label>}
          <label>Email<input type="email" value={f.email} onChange={ch('email')} required autoComplete="email" /></label>
          <label>Password
            <input type="password" value={f.password} onChange={ch('password')} required maxLength={72}
              minLength={signup ? 8 : undefined} autoComplete={signup ? 'new-password' : 'current-password'} />
            {signup && <small>At least 8 characters.</small>}
          </label>
          {signup && (
            <fieldset className="roles">
              <legend>I want to</legend>
              <label><input type="radio" name="role" value="student" checked={f.role === 'student'} onChange={ch('role')} /> Take courses</label>
              <label><input type="radio" name="role" value="instructor" checked={f.role === 'instructor'} onChange={ch('role')} /> Teach courses</label>
            </fieldset>
          )}
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn" disabled={busy}>{signup ? 'Create account' : 'Log in'}</button>
        </form>
        <p>
          {signup
            ? <>Already have an account? <Link to={`/login${qs}`}>Log in</Link></>
            : <>New here? <Link to={`/signup${qs}`}>Create an account</Link></>}
        </p>
      </div>
    </div>
  )
}

export const Login = () => <Form />
export const Signup = () => <Form signup />
