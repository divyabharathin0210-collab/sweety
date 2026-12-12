# Sweety – Blood Glucose Tracker

Node.js + Express API, PostgreSQL, React (Vite) frontend.
Users sign up, log in, record up to 4 glucose readings a day, and view daily, month-to-date and previous-month reports.

## Run it

Needs Node 18+ and PostgreSQL 14+ (or Docker).

```bash
# 1. Database (either option)
docker compose up -d                      # Postgres on :5432, tables created automatically
# or create your own DB, then: cd backend && npm run db:init

# 2. API
cd backend
cp .env.example .env                      # set DATABASE_URL and a long random JWT_SECRET
npm install
npm run dev                               # http://localhost:4000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev                               # http://localhost:5173 (proxies /api to :4000)
```

Tests: `cd backend && npm test`

## API (all except /auth need `Authorization: Bearer <token>`)

| Method | Path | Notes |
|---|---|---|
| POST | /api/auth/register | `{name, email, password}` (password ≥ 8 chars) |
| POST | /api/auth/login | `{email, password}` → `{token, user}` |
| GET | /api/readings | `?date=YYYY-MM-DD&page=1&limit=20` (pagination: bonus) |
| POST | /api/readings | `{date, slot, value}` |
| PUT | /api/readings/:id | same body as POST |
| DELETE | /api/readings/:id | |
| GET | /api/reports | `?date=YYYY-MM-DD` (default today) → daily, monthToDate, monthly |

Slots: `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.
Errors look like `{ "error": "message" }`: 422 for invalid input, 409 for slot/day rule conflicts, 401 for auth.

## Design notes

- **Passwords** are hashed with bcrypt (10 rounds). Login returns the same message for a wrong email or password. Sessions use a 7-day JWT.
- **Data isolation**: every readings/reports query filters by the user id from the token; other users' readings return 404.
- **Validation lives in `backend/src/lib/validation.js`** (pure functions, unit-tested). The frontend repeats the rules for instant feedback, but the server is the source of truth.
- **Slot/day rules** are enforced in the database too: `UNIQUE (user_id, reading_date, slot)` and `CHECK (value BETWEEN 40 AND 600)`. The "max 4 per day" check runs inside a transaction that locks the user's row, so two simultaneous requests can't exceed the limit.
- **Reports**: one query fetches the previous month through the selected date; ranges and stats are computed in `lib/reports.js` (also unit-tested). Average uses integer maths before rounding to avoid floating-point drift.

## Assumptions

- "Today" for the future-date rule is the **server's UTC date**. A user far ahead of UTC might briefly be unable to enter their local "today" – a client-sent timezone would fix this.
- With 4 slots and one reading per slot, the 4-per-day rule can only trigger when a day is full. If a day is full and you pick an already-used slot, the "4 per day" message is shown rather than the duplicate-slot message.
- The report's date picker cannot select future dates (same rule as readings).
- Editing can change date, slot and value; the same rules apply (excluding the reading being edited).
- "Previous month" means the calendar month before the selected date's month (selecting 15 Jan 2027 reports 1–31 Dec 2026).
- Tokens are kept in `localStorage` for simplicity; an httpOnly cookie would be safer for production.

## Bonus tasks done

Pagination on `GET /readings`, and `docker-compose.yml` for PostgreSQL.
Not done: charts, Redis caching, BullMQ, doctor role, frontend tests.
