# E-learning backend

Express + SQLite API. Needs Node 22.13 or newer (it uses the built-in SQLite, so nothing needs compiling).

    npm install
    cp .env.example .env     # then set JWT_SECRET (see the comment in the file)
    npm run dev              # http://localhost:4000
    npm run smoke            # with the server running: checks the main flows

Send the login token as `Authorization: Bearer <token>`.

| Method | Path | Who |
|---|---|---|
| POST | /api/auth/register  (name, email, password, role) | anyone |
| POST | /api/auth/login | anyone |
| GET / PUT | /api/auth/me (profile: name, headline, bio) | logged in |
| GET | /api/courses?q=&subject= | anyone (published only) |
| GET | /api/courses/:id | anyone (drafts: owner only) |
| GET | /api/instructor/courses | instructor |
| POST / PUT / DELETE | /api/courses, /api/courses/:id | instructor (own courses) |
| POST | /api/uploads (multipart field `video`) | instructor |
| GET | /api/me/progress | logged in |
| POST | /api/courses/:id/enroll | logged in |
| PUT | /api/courses/:id/lessons/:index/complete  ({ done: true/false }) | logged in |

Course JSON uses the same shape as the React frontend: `{ id, title, blurb, subject, level, draft, by, bio, hours, lessons: [{ t, min, video }] }`.
