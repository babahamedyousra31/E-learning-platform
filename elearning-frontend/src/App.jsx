import { useState, useEffect } from 'react'
import { Routes, Route, NavLink, Link, Navigate, useLocation } from 'react-router-dom'
import { Home, Courses, Course, Lesson, Dashboard } from './pages'
import { Login, Signup } from './account'
import { Teach, Editor } from './instructor'
import { AuthProvider, useAuth } from './auth'
import { CatalogProvider, ServerError } from './catalog'
import { api } from './api'

// Sends visitors to the login page; optionally limits a page to one role.
function Guard({ role, children }) {
  const { user, ready } = useAuth()
  const loc = useLocation()
  if (!ready) return <div className="wrap page"><p>Loading…</p></div>
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />
  if (role && user.role !== role)
    return <div className="wrap page"><h1>Instructors only</h1><p>Sign up with an instructor account to create courses.</p></div>
  return children
}

function Shell() {
  const { user, logout } = useAuth()
  const [done, setDone] = useState({}) // { courseId: [completed lesson indexes] }

  const resync = () => api('/me/progress').then(setDone).catch(() => {})
  useEffect(() => {
    if (user) resync()
    else setDone({})
  }, [user?.id])

  const enroll = id => {
    setDone(d => (d[id] ? d : { ...d, [id]: [] }))
    api(`/courses/${id}/enroll`, { method: 'POST' }).catch(resync)
  }
  const toggle = (id, i) => {
    const on = !(done[id] || []).includes(i)
    setDone(d => {
      const s = new Set(d[id] || [])
      on ? s.add(i) : s.delete(i)
      return { ...d, [id]: [...s] }
    })
    api(`/courses/${id}/lessons/${i}/complete`, { method: 'PUT', body: { done: on } }).catch(resync)
  }

  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link to="/" className="logo"><span className="mark" aria-hidden="true" />Workbook</Link>
          <nav>
            <NavLink to="/courses">Courses</NavLink>
            {user && <NavLink to="/my-courses">My courses</NavLink>}
            {user?.role === 'instructor' && <NavLink to="/teach">Teach</NavLink>}
            {user
              ? <button className="linkbtn" onClick={logout}>Log out ({user.name.split(' ')[0]})</button>
              : <><NavLink to="/login">Log in</NavLink><Link className="btn sm" to="/signup">Sign up</Link></>}
          </nav>
        </div>
      </header>
      <main>
        <ServerError />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/course/:id" element={<Course done={done} enroll={enroll} />} />
          <Route path="/course/:id/lesson/:n" element={<Guard><Lesson done={done} toggle={toggle} enroll={enroll} /></Guard>} />
          <Route path="/my-courses" element={<Guard><Dashboard done={done} /></Guard>} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/teach" element={<Guard role="instructor"><Teach /></Guard>} />
          <Route path="/teach/new" element={<Guard role="instructor"><Editor /></Guard>} />
          <Route path="/teach/:id/edit" element={<Guard role="instructor"><Editor /></Guard>} />
          <Route path="*" element={<div className="wrap page"><h1>Page not found</h1><Link to="/">Go to the home page</Link></div>} />
        </Routes>
      </main>
      <footer className="wrap foot">Workbook. Short courses, finished one lesson at a time.</footer>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <Shell />
      </CatalogProvider>
    </AuthProvider>
  )
}
