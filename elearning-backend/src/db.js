import { DatabaseSync } from 'node:sqlite' // built into Node 22.13+, nothing to compile

const raw = new DatabaseSync(process.env.DB_FILE || 'data.db')
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
raw.exec(`
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('student','instructor')),
  headline TEXT NOT NULL DEFAULT '', bio TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS courses(
  id TEXT PRIMARY KEY, instructor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, blurb TEXT NOT NULL, subject TEXT NOT NULL, level TEXT NOT NULL,
  draft INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS lessons(
  id INTEGER PRIMARY KEY, course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, title TEXT NOT NULL, minutes INTEGER NOT NULL, video TEXT NOT NULL DEFAULT '');
CREATE INDEX IF NOT EXISTS lessons_course ON lessons(course_id, position);
CREATE TABLE IF NOT EXISTS enrollments(
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
  PRIMARY KEY(user_id, course_id));
CREATE TABLE IF NOT EXISTS progress(
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
  position INTEGER NOT NULL, PRIMARY KEY(user_id, course_id, position));
`)

const db = {
  prepare: sql => raw.prepare(sql),
  // Runs fn in one transaction: all changes are saved together, or none are.
  transaction: fn => (...args) => {
    raw.exec('BEGIN')
    try { const r = fn(...args); raw.exec('COMMIT'); return r } catch (e) { raw.exec('ROLLBACK'); throw e }
  },
}
export default db
