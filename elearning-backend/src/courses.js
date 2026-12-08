import { Router } from 'express'
import crypto from 'node:crypto'
import db from './db.js'
import { auth, only, optionalAuth } from './auth.js'

const SUBJECTS = ['Web', 'Data', 'Design', 'Language']
const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
const BASE = 'SELECT c.*, u.name AS instructor, u.bio AS instructor_bio FROM courses c JOIN users u ON u.id = c.instructor_id'
const lessonsOf = db.prepare('SELECT title AS t, minutes AS min, video FROM lessons WHERE course_id = ? ORDER BY position')

// Same shape the React frontend already uses.
const shape = c => {
  const lessons = lessonsOf.all(c.id)
  const mins = lessons.reduce((s, l) => s + l.min, 0)
  return { id: c.id, title: c.title, blurb: c.blurb, subject: c.subject, level: c.level, draft: !!c.draft,
    by: c.instructor, bio: c.instructor_bio, hours: Math.max(0.5, Math.round(mins / 6) / 10), lessons }
}

function parse(b = {}) {
  const title = String(b.title || '').trim(), blurb = String(b.blurb || '').trim()
  if (!title || title.length > 120) return { error: 'Enter a course title (120 characters max).' }
  if (!blurb || blurb.length > 500) return { error: 'Enter a short description (500 characters max).' }
  if (!SUBJECTS.includes(b.subject)) return { error: 'Choose a valid subject.' }
  if (!LEVELS.includes(b.level)) return { error: 'Choose a valid level.' }
  if (!Array.isArray(b.lessons) || !b.lessons.length || b.lessons.length > 100) return { error: 'Add between 1 and 100 lessons.' }
  const lessons = []
  for (const l of b.lessons) {
    const t = String(l?.t || '').trim(), min = Math.round(+l?.min), video = String(l?.video || '').trim()
    if (!t || t.length > 120) return { error: 'Every lesson needs a title (120 characters max).' }
    if (!(min >= 1 && min <= 600)) return { error: 'Lesson length must be between 1 and 600 minutes.' }
    if (video && (!/^https?:\/\//i.test(video) || video.length > 500)) return { error: 'Video links must start with http:// or https://.' }
    lessons.push({ t, min, video })
  }
  return { title, blurb, subject: b.subject, level: b.level, draft: b.draft === false ? 0 : 1, lessons }
}

const insertLessons = (id, lessons) => {
  const ins = db.prepare('INSERT INTO lessons(course_id, position, title, minutes, video) VALUES (?,?,?,?,?)')
  lessons.forEach((l, i) => ins.run(id, i, l.t, l.min, l.video))
}
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'course'
const owned = (id, uid) => db.prepare('SELECT * FROM courses WHERE id = ? AND instructor_id = ?').get(id, uid)

export const courseRoutes = Router()

courseRoutes.get('/courses', (req, res) => {
  const q = `%${String(req.query.q || '')}%`, s = String(req.query.subject || '')
  const rows = db.prepare(`${BASE} WHERE c.draft = 0 AND (? = '' OR c.subject = ?) AND (c.title LIKE ? OR c.blurb LIKE ?) ORDER BY c.created_at DESC`).all(s, s, q, q)
  res.json(rows.map(shape))
})

courseRoutes.get('/courses/:id', optionalAuth, (req, res) => {
  const c = db.prepare(`${BASE} WHERE c.id = ?`).get(req.params.id)
  if (!c || (c.draft && c.instructor_id !== req.user?.id)) return res.status(404).json({ error: 'Course not found.' })
  res.json(shape(c))
})

courseRoutes.get('/instructor/courses', auth, only('instructor'), (req, res) =>
  res.json(db.prepare(`${BASE} WHERE c.instructor_id = ? ORDER BY c.created_at DESC`).all(req.user.id).map(shape)))

courseRoutes.post('/courses', auth, only('instructor'), (req, res) => {
  const p = parse(req.body)
  if (p.error) return res.status(400).json({ error: p.error })
  const id = `${slug(p.title)}-${crypto.randomBytes(3).toString('hex')}`
  db.transaction(() => {
    db.prepare('INSERT INTO courses(id, instructor_id, title, blurb, subject, level, draft) VALUES (?,?,?,?,?,?,?)')
      .run(id, req.user.id, p.title, p.blurb, p.subject, p.level, p.draft)
    insertLessons(id, p.lessons)
  })()
  res.status(201).json(shape(db.prepare(`${BASE} WHERE c.id = ?`).get(id)))
})

courseRoutes.put('/courses/:id', auth, only('instructor'), (req, res) => {
  if (!owned(req.params.id, req.user.id)) return res.status(404).json({ error: 'Course not found.' })
  const p = parse(req.body)
  if (p.error) return res.status(400).json({ error: p.error })
  db.transaction(() => {
    db.prepare('UPDATE courses SET title=?, blurb=?, subject=?, level=?, draft=? WHERE id=?')
      .run(p.title, p.blurb, p.subject, p.level, p.draft, req.params.id)
    db.prepare('DELETE FROM lessons WHERE course_id = ?').run(req.params.id)
    insertLessons(req.params.id, p.lessons)
  })()
  res.json(shape(db.prepare(`${BASE} WHERE c.id = ?`).get(req.params.id)))
})

courseRoutes.delete('/courses/:id', auth, only('instructor'), (req, res) => {
  if (!owned(req.params.id, req.user.id)) return res.status(404).json({ error: 'Course not found.' })
  db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id)
  res.status(204).end()
})
