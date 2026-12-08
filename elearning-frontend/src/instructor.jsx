import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from './api'
import { useAuth } from './auth'
import { useCatalog } from './catalog'
import { subjects } from './data'

export function Teach() {
  const { user, saveProfile } = useAuth()
  const { refresh } = useCatalog()
  const [p, setP] = useState({ name: user.name, headline: user.headline, bio: user.bio })
  const [list, setList] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [confirm, setConfirm] = useState(null)

  const load = () => api('/instructor/courses').then(setList).catch(e => setErr(e.message))
  useEffect(() => { load() }, [])
  const ch = k => e => { setP({ ...p, [k]: e.target.value }); setMsg('') }

  const save = async e => {
    e.preventDefault(); setErr('')
    try { await saveProfile(p); setMsg('Profile saved.'); load(); refresh() } catch (x) { setErr(x.message) }
  }
  const del = async id => {
    try { await api(`/courses/${id}`, { method: 'DELETE' }); setConfirm(null); load(); refresh() } catch (x) { setErr(x.message) }
  }

  return (
    <div className="wrap page">
      <h1>Teach on Workbook</h1>
      {err && <p className="err" role="alert">{err}</p>}
      <h2>Your instructor profile</h2>
      <form className="form" onSubmit={save}>
        <label>Full name<input value={p.name} onChange={ch('name')} required maxLength={80} /></label>
        <label>Headline<input value={p.headline} onChange={ch('headline')} maxLength={120} placeholder="Front-end developer and teacher" /></label>
        <label>About you<textarea rows="4" value={p.bio} onChange={ch('bio')} maxLength={1500} placeholder="Your background and what students will learn from you." /></label>
        <div><button className="btn">Save profile</button>{msg && <span className="ok">{msg}</span>}</div>
      </form>

      <h2>Your courses</h2>
      {list === null ? <p className="empty">Loading…</p> : list.length ? list.map(c => (
        <div className="mine" key={c.id}>
          <div>
            <h3>{c.title}</h3>
            <p className="meta"><span>{c.draft ? 'Draft' : 'Published'}</span><span>{c.lessons.length} lessons</span><span>{c.hours} hours</span></p>
          </div>
          <div className="acts">
            <Link className="small" to={`/teach/${c.id}/edit`}>Edit</Link>
            {confirm === c.id
              ? <button className="small" onClick={() => del(c.id)}>Confirm delete</button>
              : <button className="small" onClick={() => setConfirm(c.id)}>Delete</button>}
          </div>
        </div>
      )) : <p className="empty">You have not created a course yet.</p>}
      <p><Link className="btn" to="/teach/new">Create a course</Link></p>
    </div>
  )
}

const blank = () => ({ title: '', subject: subjects[0], level: 'Beginner', blurb: '', lessons: [{ t: '', min: 10, video: '' }] })

export function Editor() {
  const { id } = useParams()
  const { refresh } = useCatalog()
  const nav = useNavigate()
  const [c, setC] = useState(id ? null : blank())
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [up, setUp] = useState(null) // index of the lesson whose video is uploading

  useEffect(() => { if (id) api(`/courses/${id}`).then(setC).catch(e => setErr(e.message)) }, [id])
  if (!c) return <div className="wrap page">{err ? <><h1>Course not found</h1><p>{err}</p><Link to="/teach">Back to your courses</Link></> : <p>Loading…</p>}</div>

  const set = (k, v) => setC(x => ({ ...x, [k]: v }))
  const setL = (i, k, v) => setC(x => ({ ...x, lessons: x.lessons.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }))
  const move = (i, d) => setC(x => {
    const a = [...x.lessons], j = i + d
    if (j < 0 || j >= a.length) return x
    ;[a[i], a[j]] = [a[j], a[i]]
    return { ...x, lessons: a }
  })

  const upload = async (i, file) => {
    if (!file) return
    setUp(i); setErr('')
    try {
      const fd = new FormData()
      fd.append('video', file)
      setL(i, 'video', (await api('/uploads', { method: 'POST', body: fd })).url)
    } catch (x) { setErr(x.message) } finally { setUp(null) }
  }

  const submit = async e => {
    e.preventDefault()
    const draft = e.nativeEvent.submitter?.value === 'draft'
    const lessons = c.lessons.filter(l => l.t.trim())
    if (!lessons.length) return setErr('Add at least one lesson with a title.')
    setBusy(true); setErr('')
    try {
      await api(id ? `/courses/${id}` : '/courses', { method: id ? 'PUT' : 'POST', body: { ...c, draft, lessons } })
      await refresh()
      nav('/teach')
    } catch (x) { setErr(x.message); setBusy(false) }
  }

  return (
    <div className="wrap page">
      <h1>{id ? 'Edit course' : 'New course'}</h1>
      <form className="form" onSubmit={submit}>
        <label>Course title<input value={c.title} onChange={e => set('title', e.target.value)} required maxLength={120} /></label>
        <label>Short description<textarea rows="3" value={c.blurb} onChange={e => set('blurb', e.target.value)} required maxLength={500} placeholder="What will students be able to do after this course?" /></label>
        <div className="two">
          <label>Subject<select value={c.subject} onChange={e => set('subject', e.target.value)}>{subjects.map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Level<select value={c.level} onChange={e => set('level', e.target.value)}>{['Beginner', 'Intermediate', 'Advanced'].map(s => <option key={s}>{s}</option>)}</select></label>
        </div>

        <h2>Lessons</h2>
        <p className="meta">Paste a YouTube, Vimeo or .mp4 link, or upload a video file (mp4, webm or mov, up to 500 MB).</p>
        {c.lessons.map((l, i) => (
          <div className="lrow" key={i}>
            <div className="two">
              <label>Lesson {i + 1} title<input value={l.t} onChange={e => setL(i, 't', e.target.value)} maxLength={120} /></label>
              <label>Minutes<input type="number" min="1" max="600" value={l.min} onChange={e => setL(i, 'min', e.target.value)} /></label>
            </div>
            <label>Video link<input type="url" value={l.video} onChange={e => setL(i, 'video', e.target.value)} placeholder="https://www.youtube.com/watch?v=..." /></label>
            <label>{up === i ? 'Uploading, please wait…' : 'Or upload a video file'}
              <input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={up !== null} onChange={e => upload(i, e.target.files[0])} />
            </label>
            <div className="acts">
              <button type="button" className="small" onClick={() => move(i, -1)}>Move up</button>
              <button type="button" className="small" onClick={() => move(i, 1)}>Move down</button>
              {c.lessons.length > 1 && <button type="button" className="small" onClick={() => set('lessons', c.lessons.filter((_, j) => j !== i))}>Remove lesson</button>}
            </div>
          </div>
        ))}
        <div><button type="button" className="small" onClick={() => set('lessons', [...c.lessons, { t: '', min: 10, video: '' }])}>Add a lesson</button></div>

        {err && <p className="err" role="alert">{err}</p>}
        <div className="acts">
          <button className="btn" value="publish" disabled={busy || up !== null}>Publish course</button>
          <button className="btn ghost" value="draft" disabled={busy || up !== null}>Save as draft</button>
        </div>
      </form>
    </div>
  )
}
