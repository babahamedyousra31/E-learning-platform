import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import rateLimit from 'express-rate-limit'
import db from './db.js'

const SECRET = process.env.JWT_SECRET
if (!SECRET || SECRET.length < 16) throw new Error('Set JWT_SECRET (16+ characters) in your .env file.')

const sign = u => jwt.sign({ sub: u.id }, SECRET, { algorithm: 'HS256', expiresIn: '7d' })
const pub = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, headline: u.headline, bio: u.bio })

function userFrom(req) {
  const t = (req.headers.authorization || '').replace(/^Bearer /, '')
  try {
    const { sub } = jwt.verify(t, SECRET, { algorithms: ['HS256'] })
    return db.prepare('SELECT * FROM users WHERE id = ?').get(sub)
  } catch { return null }
}
export const auth = (req, res, next) => {
  req.user = userFrom(req)
  req.user ? next() : res.status(401).json({ error: 'Please log in.' })
}
export const optionalAuth = (req, res, next) => { req.user = userFrom(req); next() }
export const only = role => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: `Only ${role}s can do this.` })

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many attempts. Try again in a few minutes.' } })
const bad = (res, error) => res.status(400).json({ error })

export const authRoutes = Router()

authRoutes.post('/register', limiter, (req, res) => {
  const { name, email, password, role } = req.body || {}
  const n = String(name || '').trim(), e = String(email || '').trim().toLowerCase(), p = String(password || '')
  if (!n || n.length > 80) return bad(res, 'Enter your name (80 characters max).')
  if (!/^\S+@\S+\.\S+$/.test(e) || e.length > 200) return bad(res, 'Enter a valid email address.')
  if (p.length < 8 || p.length > 72) return bad(res, 'Use a password between 8 and 72 characters.')
  if (!['student', 'instructor'].includes(role)) return bad(res, 'Choose student or instructor.')
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(e)) return res.status(409).json({ error: 'An account with this email already exists.' })
  const id = db.prepare('INSERT INTO users(name, email, password_hash, role) VALUES (?,?,?,?)').run(n, e, bcrypt.hashSync(p, 10), role).lastInsertRowid
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  res.status(201).json({ token: sign(u), user: pub(u) })
})

authRoutes.post('/login', limiter, (req, res) => {
  const e = String(req.body?.email || '').trim().toLowerCase()
  const u = db.prepare('SELECT * FROM users WHERE email = ?').get(e)
  if (!u || !bcrypt.compareSync(String(req.body?.password || ''), u.password_hash))
    return res.status(401).json({ error: 'Email or password is incorrect.' })
  res.json({ token: sign(u), user: pub(u) })
})

authRoutes.get('/me', auth, (req, res) => res.json(pub(req.user)))

authRoutes.put('/me', auth, (req, res) => {
  const { name, headline = '', bio = '' } = req.body || {}
  const n = String(name || '').trim()
  if (!n || n.length > 80) return bad(res, 'Enter your name (80 characters max).')
  if (String(headline).length > 120 || String(bio).length > 1500) return bad(res, 'Headline is 120 characters max and bio is 1500.')
  db.prepare('UPDATE users SET name=?, headline=?, bio=? WHERE id=?').run(n, String(headline).trim(), String(bio).trim(), req.user.id)
  res.json(pub(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)))
})
