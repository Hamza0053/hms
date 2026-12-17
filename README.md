# Hospital Management System (HMS)

A web-based Hospital Management System built as a BSCS 5th-semester university project using **HTML5**, **Tailwind CSS**, **Vanilla JavaScript (ES6+)**, **Node.js / Express.js**, and **PostgreSQL with native SQL (`pg`)**.

## Technology Stack
- **Frontend:** HTML5, Tailwind CSS v3, Vanilla JavaScript (ES6 Modules + Fetch API), Chart.js (Reports)
- **Backend:** Node.js, Express.js, Zod validation, `helmet`, `cors`
- **Authentication:** `express-session` with `connect-pg-simple` (PostgreSQL session store), `bcryptjs`, HTTP-only cookies, CSRF protection
- **Database:** PostgreSQL using `pg` (`node-postgres`) with parameterized SQL queries, connection pooling, and transactions (no ORM)

## User Roles
- **Admin:** Full access (staff & user management, departments, doctors, patients, appointments, medical records oversight, billing, reports & analytics).
- **Receptionist:** Patient registration/updates, appointment booking/confirmations/rescheduling/cancellations, doctor directory, billing & payment recording.
- **Doctor:** Assigned appointments, assigned patient details, clinical consultations, diagnoses, and prescriptions.
- **Patient:** Self-registration, profile updates, appointment booking/cancellation, medical records & prescriptions (printable), bills & receipts (printable).

## Project Structure
- `frontend/` — Static HTML pages (`pages/`), Tailwind CSS (`css/`), ES6 modules (`js/core/`, `js/modules/`), and static assets (`public/`)
- `backend/` — Express.js API (`src/modules/`), session/CSRF/RBAC middleware (`src/middleware/`), `pg.Pool` config (`src/config/database.js`), and transaction/query helpers (`src/utils/`)
- `database/` — Canonical PostgreSQL schema (`schema.sql`), migrations (`migrations/`), and seed scripts (`seed.sql`, `seed-dev.mjs`)

## Documentation
- **[Migration Plan](MIGRATION_PLAN.md)** — Complete mapping from the original Next.js implementation to HTML/Tailwind/JS + Express.js.
- **[Project Specification](dec/PROJECT_SPEC.md)** — Original project specification and requirements.

## Local Development Setup

1. Install backend and frontend dependencies:
   ```bash
   npm run install:all
   ```

2. Ensure PostgreSQL is running and `hospital_db` is initialized (skip if your database already has tables/data):
   ```bash
   createdb -U postgres hospital_db
   psql -U postgres -d hospital_db -f database/migrations/001_init.sql
   psql -U postgres -d hospital_db -f database/seed.sql
   ```

3. Configure `backend/.env` (see `backend/.env.example`):
   ```env
   PORT=5000
   NODE_ENV=development
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/hospital_db"
   SESSION_SECRET="replace-with-a-long-random-secret"
   FRONTEND_ORIGIN="http://localhost:5000"
   ```

4. Build the Tailwind CSS stylesheet:
   ```bash
   npm run build:css
   ```

5. Start the Express server (serves both `/api/*` and `frontend/`):
   ```bash
   npm run dev
   ```
   Open `http://localhost:5000` in your browser.

   Sample dev accounts (password: `Password123!`):
   - `admin@hospital.local`
   - `reception@hospital.local`
   - `doctor@hospital.local`
   - `patient@hospital.local`

## Production Deployment
1. Provision PostgreSQL (e.g., Neon) and ensure `database/migrations/001_init.sql` has been applied.
2. Set `PORT`, `NODE_ENV=production`, `DATABASE_URL`, `SESSION_SECRET`, and `FRONTEND_ORIGIN` in your host's environment variables.
3. Run `npm run build:css` and `npm start`.
