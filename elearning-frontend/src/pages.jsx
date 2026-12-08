import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { subjects } from './data'
import { useCatalog } from './catalog'
import { useAuth } from './auth'

const color = c => `var(--${c.subject.toLowerCase()})`
const initials = n => (n || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()

function Bar({ pct }) {
  return <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100"><i style={{ width: pct + '%' }} /></div>
}

function Card({ c, pct }) {
  return (
    <Link to={`/course/${c.id}`} className="card" style={{ '--c': color(c) }}>
      <div className="thumb"><span>{c.subject}</span></div>
      <div className="cbody">
        <h3>{c.title}</h3>
        <p className="by">{c.by}</p>
        <p className="meta"><span>{c.level}</span><span>{c.lessons.length} lessons</span><span>{c.hours} h</span></p>
        {pct != null && <><Bar pct={pct} /><p className="pct">{pct}% complete</p></>}
      </div>
    </Link>
  )
}

function Player({ url }) {
  if (!url) return <div className="video"><p>No video has been added to this lesson yet.</p></div>
  const yt = url.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/)
  const vm = url.match(/vimeo\.com\/(\d+)/)
  const src = yt ? `https://www.youtube-nocookie.com/embed/${yt[1]}` : vm ? `https://player.vimeo.com/video/${vm[1]}` : null
  return src
    ? <iframe className="video" src={src} title="Lesson video" allowFullScreen />
    : <video className="video" src={url} controls />
}

function Syllabus({ c, done, cur }) {
  const d = done[c.id] || []
  return (
    <ol className="lessons">
      {c.lessons.map((l, i) => (
        <li key={i}>
          <Link to={`/course/${c.id}/lesson/${i + 1}`} aria-current={i === cur ? 'page' : undefined}>
            <span className={'tick' + (d.includes(i) ? ' on' : '')}>{d.includes(i) ? '✓' : i + 1}</span>
            <span>{l.t}</span>
            <small>{l.min} min</small>
          </Link>
        </li>
      ))}
    </ol>
  )
}

export function Home() {
  const nav = useNavigate()
  const { user } = useAuth()
  const { courses } = useCatalog()
  const [q, setQ] = useState('')
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Learn practical skills with short, clear courses.</h1>
          <p className="sub">Study at your own pace, track your progress, and finish what you start.</p>
          <form className="ask" onSubmit={e => { e.preventDefault(); nav(`/courses?q=${encodeURIComponent(q)}`) }}>
            <label htmlFor="q" className="sr">Search courses</label>
            <input id="q" value={q} onChange={e => setQ(e.target.value)} placeholder="What do you want to learn?" />
            <button className="btn">Search</button>
          </form>
          <div className="chips">{subjects.map(s => <Link key={s} className="chip" to={`/courses?s=${s}`}>{s}</Link>)}</div>
        </div>
      </section>
      <div className="wrap page">
        {courses.length ? (
          <>
            <div className="shead"><h2>Latest courses</h2><Link to="/courses">See all courses</Link></div>
            <div className="grid">{courses.slice(0, 3).map(c => <Card key={c.id} c={c} />)}</div>
          </>
        ) : <p className="empty">No courses are published yet.</p>}
      </div>
      {!user && (
        <section className="band">
          <div className="wrap">
            <div><h2>Share what you know</h2><p>Create a course, upload your lessons and teach learners on Workbook.</p></div>
            <Link className="btn" to="/signup">Become an instructor</Link>
          </div>
        </section>
      )}
    </>
  )
}

export function Courses() {
  const [sp, setSp] = useSearchParams()
  const { courses } = useCatalog()
  const q = sp.get('q') || '', s = sp.get('s') || ''
  const list = courses.filter(c => (!s || c.subject === s) && (c.title + c.subject + c.blurb).toLowerCase().includes(q.toLowerCase()))
  const set = (k, v) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n) }
  return (
    <div className="wrap page">
      <h1>All courses</h1>
      <input className="search" value={q} onChange={e => set('q', e.target.value)} placeholder="Search by topic" aria-label="Search courses" />
      <div className="tabs">
        {['', ...subjects].map(x => <button key={x} aria-pressed={s === x} onClick={() => set('s', x)}>{x || 'All'}</button>)}
      </div>
      {list.length
        ? <div className="grid">{list.map(c => <Card key={c.id} c={c} />)}</div>
        : <p className="empty">No course matches your search. Clear it or pick another subject.</p>}
    </div>
  )
}

export function Course({ done, enroll }) {
  const { id } = useParams()
  const { find, loading } = useCatalog()
  const { user } = useAuth()
  const c = find(id)
  if (!c) return <div className="wrap page">{loading ? <p>Loading…</p> : <><h1>Course not found</h1><Link to="/courses">Back to all courses</Link></>}</div>
  const d = done[id]
  const first = c.lessons.findIndex((_, i) => !(d || []).includes(i))
  const pct = d ? Math.round((d.length / c.lessons.length) * 100) : 0
  return (
    <>
      <section className="chead">
        <div className="wrap">
          <p className="crumb"><Link to="/courses">Courses</Link> / {c.subject}</p>
          <h1>{c.title}</h1>
          <p className="lead">{c.blurb}</p>
          <p className="meta"><span>{c.level}</span><span>{c.lessons.length} lessons</span><span>{c.hours} hours</span></p>
          <div className="who">
            <span className="avatar" aria-hidden="true">{initials(c.by)}</span>
            <div><b>{c.by}</b>{c.bio && <p>{c.bio}</p>}</div>
          </div>
        </div>
      </section>
      <div className="wrap page split">
        <div><h2>Lessons</h2><Syllabus c={c} done={done} cur={-1} /></div>
        <aside className="side">
          {d ? (
            <>
              <p><b>{pct}% complete</b></p>
              <Bar pct={pct} />
              <Link className="btn block" to={`/course/${id}/lesson/${first < 0 ? 1 : first + 1}`}>
                {first < 0 ? 'Review lesson 1' : `Continue with lesson ${first + 1}`}
              </Link>
            </>
          ) : (
            <>
              <p><b>Free</b>. Start now and your progress is saved.</p>
              {user
                ? <Link className="btn block" to={`/course/${id}/lesson/1`} onClick={() => enroll(id)}>Enroll and start</Link>
                : <Link className="btn block" to={`/login?next=${encodeURIComponent(`/course/${id}`)}`}>Log in to enroll</Link>}
            </>
          )}
        </aside>
      </div>
    </>
  )
}

export function Lesson({ done, toggle }) {
  const { id, n } = useParams()
  const { find, loading } = useCatalog()
  const c = find(id), i = +n - 1
  const l = c && c.lessons[i]
  if (!l) return loading ? <div className="wrap page"><p>Loading…</p></div> : <Navigate to="/courses" replace />
  const ok = (done[id] || []).includes(i)
  return (
    <div className="wrap page split">
      <div>
        <p className="crumb"><Link to={`/course/${id}`}>{c.title}</Link></p>
        <Player url={l.video} />
        <h1 className="lt">{l.t}</h1>
        <p className="meta"><span>Lesson {i + 1} of {c.lessons.length}</span><span>{l.min} minutes</span></p>
        <button className={'btn' + (ok ? ' ghost' : '')} onClick={() => toggle(id, i)}>
          {ok ? 'Completed. Undo' : 'Mark as complete'}
        </button>
        <div className="pn">
          {i > 0 ? <Link to={`/course/${id}/lesson/${i}`}>Previous lesson</Link> : <span />}
          {i < c.lessons.length - 1 && <Link className="btn" to={`/course/${id}/lesson/${i + 2}`}>Next lesson</Link>}
        </div>
      </div>
      <aside><Syllabus c={c} done={done} cur={i} /></aside>
    </div>
  )
}

export function Dashboard({ done }) {
  const { courses } = useCatalog()
  const mine = courses.filter(c => done[c.id])
  return (
    <div className="wrap page">
      <h1>My courses</h1>
      {mine.length
        ? <div className="grid">{mine.map(c => <Card key={c.id} c={c} pct={Math.round((done[c.id].length / c.lessons.length) * 100)} />)}</div>
        : <p className="empty">You have not enrolled in a course yet. <Link to="/courses">Browse courses</Link> and pick one to start.</p>}
    </div>
  )
}
