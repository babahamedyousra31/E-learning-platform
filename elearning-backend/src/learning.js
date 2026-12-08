import { Router } from 'express'
import db from './db.js'
import { auth } from './auth.js'

export const learningRoutes = Router()
const published = id => db.prepare('SELECT id FROM courses WHERE id = ? AND draft = 0').get(id)

// { courseId: [completed lesson indexes] } for every course the student enrolled in
learningRoutes.get('/me/progress', auth, (req, res) => {
  const out = {}
  db.prepare('SELECT course_id FROM enrollments WHERE user_id = ?').all(req.user.id).forEach(r => (out[r.course_id] = []))
  db.prepare(`SELECT course_id, position FROM progress p WHERE user_id = ?
    AND position < (SELECT COUNT(*) FROM lessons WHERE course_id = p.course_id) ORDER BY position`)
    .all(req.user.id).forEach(r => out[r.course_id]?.push(r.position))
  res.json(out)
})

learningRoutes.post('/courses/:id/enroll', auth, (req, res) => {
  if (!published(req.params.id)) return res.status(404).json({ error: 'Course not found.' })
  db.prepare('INSERT OR IGNORE INTO enrollments(user_id, course_id) VALUES (?,?)').run(req.user.id, req.params.id)
  res.status(204).end()
})

// Marking a lesson also enrolls the student, so the frontend needs one call.
learningRoutes.put('/courses/:id/lessons/:index/complete', auth, (req, res) => {
  const i = Number(req.params.index), id = req.params.id
  if (!published(id)) return res.status(404).json({ error: 'Course not found.' })
  const count = db.prepare('SELECT COUNT(*) AS n FROM lessons WHERE course_id = ?').get(id).n
  if (!Number.isInteger(i) || i < 0 || i >= count) return res.status(400).json({ error: 'That lesson does not exist.' })
  db.prepare('INSERT OR IGNORE INTO enrollments(user_id, course_id) VALUES (?,?)').run(req.user.id, id)
  if (req.body?.done === false) db.prepare('DELETE FROM progress WHERE user_id=? AND course_id=? AND position=?').run(req.user.id, id, i)
  else db.prepare('INSERT OR IGNORE INTO progress(user_id, course_id, position) VALUES (?,?,?)').run(req.user.id, id, i)
  res.json({ done: req.body?.done !== false })
})
