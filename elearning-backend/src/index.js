import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { authRoutes, auth, only } from './auth.js'
import { courseRoutes } from './courses.js'
import { learningRoutes } from './learning.js'

const PORT = process.env.PORT || 4000
const PUBLIC_URL = process.env.PUBLIC_URL || `http://localhost:${PORT}`
const EXT = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' }
fs.mkdirSync('uploads', { recursive: true })

const upload = multer({
  storage: multer.diskStorage({
    destination: 'uploads',
    filename: (req, f, cb) => cb(null, crypto.randomBytes(16).toString('hex') + EXT[f.mimetype]),
  }),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (req, f, cb) => cb(null, f.mimetype in EXT),
})

const app = express()
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })) // videos are played from the frontend's origin
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json({ limit: '100kb' }))
app.use('/uploads', express.static('uploads'))

app.use('/api/auth', authRoutes)
app.use('/api', courseRoutes)
app.use('/api', learningRoutes)
app.post('/api/uploads', auth, only('instructor'), upload.single('video'), (req, res) =>
  req.file
    ? res.status(201).json({ url: `${PUBLIC_URL}/uploads/${req.file.filename}` })
    : res.status(400).json({ error: 'Choose an mp4, webm or mov video file.' }))

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }))
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Video is larger than 500 MB.' })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' })
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

app.listen(PORT, () => console.log(`API running on ${PUBLIC_URL}`))
