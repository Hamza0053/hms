# Hospital Management System (HMS)

A web-based Hospital Management System built as a BSCS 5th-semester university project using **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Auth.js**, **Zod**, **Recharts**, and **PostgreSQL with native SQL (`pg`)**.

## Technology Stack
- **Framework:** Next.js 16 (App Router, Server Components, Server Actions)
- **Language:** Strict TypeScript
- **Styling & UI:** Tailwind CSS v4, Lucide React, Recharts
- **Authentication:** Auth.js v5 (Credentials + JWT session) with `bcryptjs`
- **Validation:** Zod
- **Database:** PostgreSQL using `pg` (node-postgres) with parameterized SQL queries and connection pooling (no ORM)

## User Roles
- **Admin:** Full access (staff & user management, departments, doctors, patients, appointments, medical records oversight, billing, reports & analytics).
- **Receptionist:** Patient registration/updates, appointment booking/confirmations/cancellations, doctor directory, billing & payment recording.
- **Doctor:** Assigned appointments, assigned patient details, clinical consultations, diagnoses, and prescriptions.
- **Patient:** Self-registration, profile updates, appointment booking/cancellation, medical records & prescriptions, bills & receipts.

## Local Development Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create a local PostgreSQL database named `hospital_db`:
   ```bash
   createdb -U postgres hospital_db
   ```

3. Copy `.env.example` to `.env.local` and configure your environment variables:
   ```env
   DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/hospital_db"
   AUTH_SECRET="your-random-secret"
   ```

4. Apply the initial SQL migration and development seed:
   ```bash
   psql -U postgres -d hospital_db -f database/migrations/001_init.sql
   psql -U postgres -d hospital_db -f database/seed.sql
   node --env-file=.env.local database/seed-dev.mjs
   ```
   Sample dev accounts (password: `Password123!`):
   - `admin@hospital.local`
   - `reception@hospital.local`
   - `doctor@hospital.local`
   - `patient@hospital.local`

5. Start the development server:
   ```bash
   npm run dev
   ```

## Production Deployment (Vercel + Neon)
1. Provision a PostgreSQL database on Neon and run `database/migrations/001_init.sql` against it.
2. Configure `DATABASE_URL` (Neon pooled connection string) and `AUTH_SECRET` in Vercel environment variables.
3. Never run `database/seed.sql` or `database/seed-dev.mjs` automatically in production.
