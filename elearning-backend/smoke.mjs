// Run with the server started: npm run smoke
const B = process.env.API || 'http://localhost:4000/api'
const call = async (m, p, body, t) => {
  const r = await fetch(B + p, { method: m, headers: { 'Content-Type': 'application/json', ...(t && { Authorization: 'Bearer ' + t }) }, body: body && JSON.stringify(body) })
  return { s: r.status, d: await r.json().catch(() => null) }
}
const ok = (n, c) => { console.log(c ? 'PASS' : 'FAIL', n); if (!c) process.exitCode = 1 }
const e = Date.now(), course = { title: 'Test course', blurb: 'A test.', subject: 'Web', level: 'Beginner', draft: false, lessons: [{ t: 'One', min: 10, video: 'https://youtu.be/dQw4w9WgXcQ' }, { t: 'Two', min: 20 }] }

let r = await call('POST', '/auth/register', { name: 'Amina', email: `i${e}@x.com`, password: 'password123', role: 'instructor' }); const it = r.d?.token
ok('register instructor', r.s === 201 && it)
r = await call('POST', '/auth/register', { name: 'Sam', email: `s${e}@x.com`, password: 'password123', role: 'student' }); const st = r.d?.token
r = await call('POST', '/auth/login', { email: `s${e}@x.com`, password: 'wrong-password' }); ok('bad login rejected', r.s === 401)
r = await call('POST', '/courses', course, st); ok('student cannot create course', r.s === 403)
r = await call('POST', '/courses', { ...course, lessons: [] }, it); ok('invalid course rejected', r.s === 400)
r = await call('POST', '/courses', course, it); const id = r.d?.id; ok('instructor creates course', r.s === 201 && r.d.hours === 0.5)
r = await call('GET', '/courses'); ok('course is public', r.d.some(c => c.id === id && c.by === 'Amina'))
r = await call('PUT', `/courses/${id}/lessons/1/complete`, { done: true }, st); ok('student completes lesson', r.s === 200)
r = await call('GET', '/me/progress', null, st); ok('progress shape', JSON.stringify(r.d[id]) === '[1]')
r = await call('PUT', `/courses/${id}`, { ...course, draft: true }, st); ok('student cannot edit course', r.s === 403)
r = await call('PUT', `/courses/${id}`, { ...course, draft: true }, it); ok('instructor unpublishes', r.s === 200)
r = await call('GET', '/courses'); ok('draft hidden from catalog', !r.d.some(c => c.id === id))
r = await call('GET', `/courses/${id}`); ok('draft hidden from public', r.s === 404)
r = await call('DELETE', `/courses/${id}`, null, it); ok('instructor deletes course', r.s === 204)
