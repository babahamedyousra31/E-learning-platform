// Adds a demo instructor and four sample courses so the catalog is not empty.
// Run once:  node seed.js   (delete data.db first to start over)
import 'dotenv/config'
import bcrypt from 'bcryptjs'
import db from './src/db.js'

const EMAIL = 'amina@example.com'
if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(EMAIL)) {
  console.log('Sample data already exists.')
  process.exit(0)
}
const uid = db.prepare('INSERT INTO users(name, email, password_hash, role, headline, bio) VALUES (?,?,?,?,?,?)')
  .run('Amina Haddad', EMAIL, bcrypt.hashSync('password123', 10), 'instructor', 'Web developer and teacher',
    'I have helped beginners build their first websites for ten years.').lastInsertRowid

const L = s => s.split('|').map(x => { const [t, m] = x.split(':'); return [t, +m] })
const courses = [
  ['html-css', 'HTML and CSS from a blank file', 'Build and publish a real one-page site, starting from an empty folder.', 'Web', 'Beginner',
    L('Your first page:12|Text, links and images:18|Layout with flexbox:25|Making it work on phones:20|Publishing your site:10')],
  ['python-sheets', 'Python for spreadsheet people', 'Clean, sort and summarize data with a few lines of code instead of formulas.', 'Data', 'Beginner',
    L('Install Python and run a script:15|Read a CSV file:20|Filter and sort rows:25|Totals and averages:22|Save a clean report:14')],
  ['type-basics', 'Typography for people who are not designers', 'Pick fonts, set sizes and spacing so your documents are easy to read.', 'Design', 'Beginner',
    L('Why some text is hard to read:10|Choosing two fonts:16|Size, line height and width:18|Fixing a real slide:20')],
  ['french-travel', 'Everyday French for travel', 'Order food, ask for directions and handle a hotel desk in French.', 'Language', 'Beginner',
    L('Greetings and polite phrases:12|Ordering at a café:15|Asking for directions:15|Hotels and trains:18|Solving small problems:14')],
]
for (const [id, title, blurb, subject, level, lessons] of courses) {
  db.prepare('INSERT INTO courses(id, instructor_id, title, blurb, subject, level, draft) VALUES (?,?,?,?,?,?,0)').run(id, uid, title, blurb, subject, level)
  lessons.forEach(([t, m], i) => db.prepare('INSERT INTO lessons(course_id, position, title, minutes, video) VALUES (?,?,?,?,?)').run(id, i, t, m, ''))
}
console.log(`Added ${courses.length} courses. Demo instructor login: ${EMAIL} / password123`)
