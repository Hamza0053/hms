# Hospital Management System (HMS) — Complete Architecture & Technical Learning Guide

> [!NOTE]
> Every file path, function name, SQL query, table, and behavior in this guide is taken directly from your existing codebase. Nothing has been modified or invented.

---

## 1. Project Overview

The **Hospital Management System (HMS)** is a centralized web application built to manage core hospital operations across four user roles: **Admin**, **Receptionist**, **Doctor**, and **Patient**.

### Why Next.js instead of a separate React frontend + Express backend?
In a traditional React + Express setup, you maintain two separate projects:
1. A React SPA (Single Page Application) that runs in the browser and fetches JSON from an API.
2. An Express server that handles routing, authentication, and database queries.

With **Next.js (App Router)**, both live in **one unified full-stack codebase**:
- **Server Components** run only on the server, talk directly to PostgreSQL via `pg`, and stream rendered HTML to the browser — eliminating the need to write dozens of REST API endpoints just to load pages.
- **Server Actions** (`"use server"`) handle form submissions and mutations (like creating a patient or recording a prescription) directly from React forms without manually writing `fetch("/api/...")` boilerplate.
- **Route Handlers** (`src/app/api/.../route.ts`) are only needed where an HTTP endpoint is explicitly required — in this project, only `src/app/api/auth/[...nextauth]/route.ts` for Auth.js.

---

## 2. Technology Stack

| Layer | Technology | Version (from `package.json`) | Purpose in This Project |
| :--- | :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.5.1` | Full-stack React framework, file-based routing, SSR, Server Components, Server Actions |
| **Language** | TypeScript | `^5` | Compile-time type safety across DB rows, forms, and components |
| **UI Library** | React / React DOM | `19.3.1` | Component rendering and hooks (`useState`, `useEffect`, `useActionState`, `useTransition`) |
| **Styling** | Tailwind CSS | `4.3.3` | Utility-first styling in `src/app/globals.css` and component `className`s |
| **Icons** | Lucide React | `^1.91.0` | Consistent UI icons (`Stethoscope`, `Users`, `CalendarDays`, etc.) |
| **Database** | PostgreSQL + `pg` | `^8.23.1` | Relational database queried via raw parameterized SQL (`node-postgres`, no ORM) |
| **Authentication** | Auth.js (`next-auth`) | `^5.0.0-beta.32` | Credentials login, JWT sessions, middleware route protection |
| **Password Hashing** | `bcryptjs` | `^3.0.3` | Salted password hashing (`bcrypt.hash`) and verification (`bcrypt.compare`) |
| **Validation** | Zod | `^4.6.7` | Runtime schema validation for all form inputs and credentials |
| **Charts** | Recharts | `^3.11.3` | Bar charts on `/dashboard/reports` (`ReportsCharts`) |

---

## 3. Folder Structure

### Simplified Project Structure Diagram

```text
hospital-management-system/
├── database/
│   ├── schema.sql               # Canonical PostgreSQL tables, indexes, triggers
│   ├── seed.sql                 # Seed SQL data
│   ├── seed-dev.mjs             # Local development seeding script
│   └── migrations/001_init.sql  # Initial SQL migration
├── public/                      # Static assets (dashboardwelcome.png, Blue Arc Hospital Logo.png)
└── src/
    ├── middleware.ts            # Edge/request gatekeeper for /dashboard/*, /login, /register
    ├── types/
    │   ├── database.ts          # TypeScript interfaces matching PostgreSQL tables
    │   └── next-auth.d.ts       # Module augmentation adding id & role to Auth.js Session/User
    ├── lib/
    │   ├── db.ts                # pg Pool singleton, query(), withTransaction()
    │   ├── auth.config.ts       # Edge-safe Auth.js config (JWT strategy, authorized callback)
    │   ├── auth.ts              # Full Auth.js setup with Credentials provider + bcrypt + DB query
    │   ├── rbac.ts              # requirePageAuth(), requireActionAuth(), role ID helpers
    │   ├── navigation.ts        # Role-filtered sidebar menu items (DASHBOARD_NAV_ITEMS)
    │   └── utils.ts             # cn(), formatDate(), formatCurrency()
    ├── components/
    │   ├── layout/dashboard-shell.tsx  # Client shell: sidebar, topbar, quick search, sign-out
    │   ├── shared/              # Reusable UI blocks (PageHeader, StatCard, EmptyState, ConfirmDialog, PrintButton)
    │   └── ui/                  # Base primitives (Button, Badge, Card, Dialog, AlertDialog)
    ├── modules/                 # Feature-sliced business logic (actions, queries, schemas, components)
    │   ├── auth/
    │   ├── dashboard/
    │   ├── departments/
    │   ├── doctors/
    │   ├── patients/
    │   ├── appointments/
    │   ├── medical-records/
    │   ├── billing/
    │   └── reports/
    └── app/                     # Next.js App Router pages & layouts
        ├── layout.tsx           # Root HTML/body layout + Geist fonts
        ├── page.tsx             # Public landing page (redirects to /dashboard if logged in)
        ├── (auth)/              # Route group for /login and /register
        ├── (dashboard)/         # Route group protected by DashboardLayout
        │   ├── layout.tsx       # Calls requirePageAuth() & wraps children in DashboardShell
        │   └── dashboard/       # All /dashboard/* routes
        └── api/auth/[...nextauth]/route.ts  # Auth.js GET/POST API handler
```

### Directory Responsibilities & Communication

| Directory | What It Contains | Why It Exists | Communicates With | Concrete Example |
| :--- | :--- | :--- | :--- | :--- |
| `database/` | `schema.sql`, `seed.sql`, `migrations/` | Version-controlled PostgreSQL schema & triggers | PostgreSQL server (run manually/via scripts) | [`schema.sql`](file:///c:/Users/User/Desktop/hospital-management-system/database/schema.sql) defines `users`, `patients`, `appointments`, etc. |
| `src/lib/` | Shared core infrastructure (`db.ts`, `auth.ts`, `rbac.ts`) | Centralizes DB pooling, auth, and RBAC | `src/modules/`, `src/app/`, `src/middleware.ts` | [`rbac.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/rbac.ts) exports `requirePageAuth` & `requireActionAuth` |
| `src/types/` | TypeScript type definitions | Shared compile-time contracts | `src/lib/`, `src/modules/`, `src/app/` | [`database.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/types/database.ts) defines `PatientRow`, `UserRole` |
| `src/modules/` | Feature folders (`patients/`, `billing/`, etc.) | Keeps SQL queries, Zod schemas, Server Actions, and feature UI together | `src/lib/db.ts`, `src/lib/rbac.ts`, `src/app/` | [`src/modules/patients/queries.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/queries.ts) runs SQL for patients |
| `src/components/` | `ui/`, `shared/`, `layout/` | Reusable presentational & layout components | `src/app/`, `src/modules/` | [`dashboard-shell.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/components/layout/dashboard-shell.tsx) renders sidebar + topbar |
| `src/app/` | App Router pages, layouts, API route | Maps URLs to React Server Components | `src/modules/`, `src/lib/rbac.ts`, `src/components/` | [`patients/page.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/patients/page.tsx) serves `/dashboard/patients` |

---

## 4. Next.js Fundamentals

### App Router vs Pages Router
This project uses the **App Router** (`src/app/`). Every folder inside `src/app/` represents a URL segment, and a `page.tsx` file inside that folder makes that URL publicly routable.

### Special File Conventions
- **Route Groups `(folder)`**: Folders wrapped in parentheses — [`src/app/(auth)/`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(auth)/login/page.tsx) and [`src/app/(dashboard)/`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/layout.tsx) — organize routes and share layouts **without adding `(auth)` or `(dashboard)` to the URL**. Thus `src/app/(auth)/login/page.tsx` is `/login`, and `src/app/(dashboard)/dashboard/patients/page.tsx` is `/dashboard/patients`.
- **Dynamic Routes `[id]`**: Brackets create parameterized URL segments:
  - [`src/app/(dashboard)/dashboard/patients/[id]/page.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/patients/[id]/page.tsx) → `/dashboard/patients/12` (`params` resolves `{ id: "12" }`).
  - [`src/app/(dashboard)/dashboard/appointments/[id]/consult/page.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/appointments/[id]/consult/page.tsx) → `/dashboard/appointments/5/consult`.
- **`layout.tsx`**: Wraps child pages and persists across navigation.
  - [`src/app/layout.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/layout.tsx) sets `<html>`, `<body>`, and Geist fonts.
  - [`src/app/(dashboard)/layout.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/layout.tsx) authenticates the user (`await requirePageAuth()`) and wraps all `/dashboard/*` pages in `<DashboardShell user={user}>`.
- **`page.tsx`**: The UI rendered for a specific URL (e.g., `PatientsPage`).
- **`loading.tsx` and `error.tsx`**: Built-in Next.js App Router conventions for automatic Suspense fallbacks and Error Boundaries. **Note:** This codebase currently does **not** define `loading.tsx` or `error.tsx` files; instead, loading states are handled locally in forms via `useActionState`'s `isPending` (e.g., `"Saving..."` in [`patient-form.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/components/patient-form.tsx#L230)), and action errors are returned as `{ error: string }` state objects. Invalid IDs or missing records call Next.js's built-in `notFound()`.

### Built-in Next.js Features vs Application Logic

| Next.js Built-in Feature | Application Logic (Written by Us) |
| :--- | :--- |
| File-system routing (`app/`, `(dashboard)/`, `[id]/`) | `requirePageAuth()` / `requireActionAuth()` in `src/lib/rbac.ts` |
| Server Components (`async function Page()`) | `listPatients()`, `createWalkInPatient()`, etc. in `src/modules/*/queries.ts` |
| Server Actions (`"use server"`) + `revalidatePath()` | Zod validation (`safeParse`) + PostgreSQL queries via `pg` |
| `redirect()` and `notFound()` from `next/navigation` | `DashboardShell` sidebar, `PatientModal`, `ConsultationForm` |
| `middleware.ts` request interception | `authConfig.authorized` callback deciding who can enter `/dashboard` |

---

## 5. Request Lifecycle (`/dashboard/patients`)

When a user opens `/dashboard/patients`:

```mermaid
flowchart TD
    A["1. Browser sends GET /dashboard/patients + Session Cookie"] --> B["2. src/middleware.ts runs authConfig.authorized"]
    B -->|No valid JWT| C["Redirect to /login"]
    B -->|Valid JWT| D["3. RootLayout renders html/body"]
    D --> E["4. DashboardLayout calls requirePageAuth()"]
    E --> F["Renders DashboardShell (Client Component)"]
    F --> G["5. PatientsPage (Server Component) runs"]
    G --> H["Calls requirePageAuth(['admin','receptionist','doctor'])"]
    H --> I["Reads searchParams (search, gender, page)"]
    I --> J["6. If doctor, calls getDoctorIdByUserId(user.id)"]
    J --> K["7. Calls listPatients() -> query() in src/lib/db.ts"]
    K --> L["8. PostgreSQL executes COUNT(*) and SELECT ... LIMIT/OFFSET"]
    L --> M["9. PatientsPage renders HTML table + PatientModal"]
    M --> N["10. Browser renders HTML & hydrates Client Components"]
```

### Step-by-Step Breakdown
1. **Browser Request**: Browser sends `GET /dashboard/patients` along with the HTTP-only Auth.js session cookie.
2. **Middleware**: [`src/middleware.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/middleware.ts) matches `/dashboard/:path*` and runs `authorized` in [`src/lib/auth.config.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/auth.config.ts#L13-L28). Unauthenticated requests are redirected to `/login`.
3. **Layouts**: Next.js executes [`src/app/layout.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/layout.tsx) and [`src/app/(dashboard)/layout.tsx`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/layout.tsx). `DashboardLayout` calls `requirePageAuth()` and passes `user` to `<DashboardShell>`.
4. **Page Execution & Role Check**: [`PatientsPage`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/patients/page.tsx#L12-L36) calls `requirePageAuth(["admin", "receptionist", "doctor"])`. If a `patient` tries to visit `/dashboard/patients`, `requirePageAuth` redirects them to `/dashboard`.
5. **Server-Side Data Fetching**: If the user is a doctor, `getDoctorIdByUserId(user.id)` resolves their `doctors.id`. Then `listPatients({ search, gender, doctorId, page, pageSize })` runs on the server.
6. **SQL Execution**: [`listPatients`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/queries.ts#L4-L60) calls `query()` in `src/lib/db.ts`, executing parameterized `COUNT(*)` and `SELECT` queries against PostgreSQL.
7. **HTML + Hydration**: Next.js renders the JSX table on the server and streams HTML to the browser. Client Components (`DashboardShell`, `PatientModal`) hydrate in the browser so buttons, search shortcuts (`Ctrl+K`), and modals become interactive.
8. **User Interaction (e.g., Clicking "Add Patient")**: `PatientModal` updates React `useState(true)` to open the `<Dialog>`. Submitting the form triggers `createPatientAction` (a Server Action POST request), which validates with Zod, inserts into PostgreSQL, calls `revalidatePath("/dashboard/patients")`, and triggers `router.refresh()` so the server re-fetches the updated table.

---

## 6. Frontend Architecture

### Server Components vs Client Components
- **Server Components (Default)**: Every `page.tsx` and `layout.tsx` in `src/app/` is an `async` Server Component. They never ship database code or `pg` to the browser. Example: [`PatientsPage`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/patients/page.tsx), [`MedicalRecordDetailPage`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/(dashboard)/dashboard/medical-records/[id]/page.tsx).
- **Client Components (`"use client"`)**: Used only when browser interactivity, event listeners, or React hooks are needed:
  - [`DashboardShell`](file:///c:/Users/User/Desktop/hospital-management-system/src/components/layout/dashboard-shell.tsx): Uses `usePathname`, `useRouter`, `useState` (dropdowns/mobile drawer), `useRef`, and `useEffect` (`Ctrl+K` & click-outside listeners).
  - [`PatientForm`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/components/patient-form.tsx): Uses `useActionState` and `useEffect`.
  - [`ConsultationForm`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/medical-records/components/consultation-form.tsx): Uses `useState` for dynamic medication rows (`items`), `useActionState`, `useEffect`, and `useRouter`.
  - [`AppointmentRowActions`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/appointments/components/appointment-row-actions.tsx): Uses `useTransition` (`startTransition`) to call `updateAppointmentStatusAction` without blocking the UI.
  - [`ReportsCharts`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/reports/components/reports-charts.tsx): Uses Recharts (`BarChart`, `ResponsiveContainer`), which requires browser DOM measurement.
  - [`PrintButton`](file:///c:/Users/User/Desktop/hospital-management-system/src/components/shared/print-button.tsx): Calls `window.print()`.

### Key React & Next.js Patterns Used
- **Props vs State**: Server Components pass database data down as **props** (e.g., `<PatientModal patient={p} />` or `<ReportsCharts byStatus={byStatus} ... />`). Client Components manage UI state with **`useState`** (e.g., `open` modal state, `items` array in `ConsultationForm`).
- **Server Actions vs Route Handlers**: All mutations (`createPatientAction`, `createAppointmentAction`, `createConsultationAction`, `generateBillAction`, `recordPaymentAction`) use **Server Actions** (`"use server"`). The only Route Handler is [`src/app/api/auth/[...nextauth]/route.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/app/api/auth/[...nextauth]/route.ts) required by Auth.js.

---

## 7. Backend Architecture

### Connection & Pooling (`src/lib/db.ts`)
- Reads `process.env.DATABASE_URL` in [`getDatabaseUrl()`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/db.ts#L7-L15).
- Creates a `pg.Pool` in [`createPool()`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/db.ts#L17-L30):
  - `max`: `5` in production (safe for Vercel serverless + Neon), `10` in development.
  - `ssl`: disabled for `localhost`/`127.0.0.1`, `{ rejectUnauthorized: false }` for cloud PostgreSQL (Neon).
- Stores the pool on `globalThis.__hmsPgPool` in [`getPool()`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/db.ts#L36-L41) so Next.js Hot Module Replacement (HMR) in development doesn't exhaust database connections.

### Query Organization & Parameterized SQL
- Every module in `src/modules/<feature>/` separates concerns into:
  - `schemas.ts`: Zod validation schemas.
  - `queries.ts`: Raw parameterized SQL queries (`$1, $2, ...`) returning typed rows.
  - `actions.ts`: `"use server"` functions that enforce `requireActionAuth`, validate with Zod, call `queries.ts`, and call `revalidatePath()`.
- **Parameterized queries**: User input is never concatenated into SQL strings. Instead, [`query(text, params)`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/db.ts#L46-L52) passes values separately in an array (`[email]`), preventing SQL injection.
- **Transactions**: [`withTransaction(fn)`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/db.ts#L57-L72) checks out a single `PoolClient`, runs `BEGIN`, executes `fn(client)`, runs `COMMIT` on success or `ROLLBACK` on any thrown error, and always calls `client.release()` in `finally`.

### End-to-End Trace 1: Fetching All Patients
`PatientsPage` (`src/app/(dashboard)/dashboard/patients/page.tsx`) → `requirePageAuth(["admin", "receptionist", "doctor"])` → `listPatients()` (`src/modules/patients/queries.ts`) → `query()` (`src/lib/db.ts`) → PostgreSQL `COUNT(*)` & `SELECT p.* FROM patients p ... LIMIT $n OFFSET $m` → returns `{ patients: PatientRow[], total: number }` → rendered as HTML table in `PatientsPage`.

### End-to-End Trace 2: Creating a New Patient
1. User clicks **Add Patient** in [`PatientModal`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/components/patient-modal.tsx) and submits [`PatientForm`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/components/patient-form.tsx).
2. React's `useActionState` invokes [`createPatientAction`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/actions.ts#L30-L52) on the server.
3. `requireActionAuth(["admin", "receptionist"])` verifies session + active DB user + role.
4. `patientSchema.safeParse(...)` validates `FormData`.
5. [`createWalkInPatient`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/patients/queries.ts#L88-L131) runs inside `withTransaction`: inserts a row with a temporary code (`TMP-...`), receives `RETURNING id`, formats `PAT-00001`, and updates `patient_code`.
6. `revalidatePath("/dashboard/patients")` invalidates the server cache; `PatientForm` sees `state.success`, calls `onSuccess()` (`setOpen(false)` + `router.refresh()`), and the UI updates.

---

## 8. PostgreSQL Architecture (`database/schema.sql`)

### Tables & Responsibilities
1. `users`: Login credentials (`email`, `password_hash`), `role` (`admin`, `receptionist`, `doctor`, `patient`), `is_active`.
2. `departments`: Clinical departments (`name`, `description`).
3. `doctors`: Doctor profile linked 1-to-1 with `users` (`user_id UNIQUE`) and many-to-1 with `departments` (`department_id`), storing `consultation_fee`, `available_days`, `start_time`, `end_time`.
4. `patients`: Patient demographics, `patient_code` (`UNIQUE`), optional 1-to-1 link to `users` (`user_id UNIQUE`, `NULL` for walk-in patients).
5. `appointments`: Links `patients`, `doctors`, and `booked_by_user_id` (`users`), with `status` (`pending`, `confirmed`, `completed`, `cancelled`).
6. `medical_records`: 1-to-1 with `appointments` (`appointment_id UNIQUE`), storing `symptoms`, `diagnosis`, `treatment_notes`, `follow_up_date`.
7. `prescriptions`: 1-to-1 with `medical_records` (`medical_record_id UNIQUE`), storing `instructions`.
8. `prescription_items`: 1-to-many under `prescriptions` (`ON DELETE CASCADE`), storing `medication_name`, `dosage`, `frequency`, `duration`, `notes`.
9. `bills`: 1-to-1 with `appointments` (`appointment_id UNIQUE`), storing `bill_number`, `consultation_fee`, `additional_charges`, `discount`, `total_amount`, `paid_amount`, `status` (`unpaid`, `partially_paid`, `paid`).
10. `payments`: 1-to-many under `bills`, recording individual `amount`, `payment_method` (`cash`, `card`, `bank_transfer`), `reference_number`.

### Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o| doctors : "has profile (user_id)"
    users ||--o| patients : "portal account (user_id)"
    users ||--o{ appointments : "books (booked_by_user_id)"
    users ||--o{ bills : "creates (created_by_user_id)"
    users ||--o{ payments : "records (recorded_by_user_id)"
    departments ||--o{ doctors : "contains"
    patients ||--o{ appointments : "attends"
    doctors ||--o{ appointments : "assigned to"
    appointments ||--o| medical_records : "produces"
    appointments ||--o| bills : "generates"
    medical_records ||--o| prescriptions : "includes"
    prescriptions ||--o{ prescription_items : "lists"
    bills ||--o{ payments : "receives"
```

### Data Integrity Constraints
- **Slot Uniqueness**: Partial unique index `uq_appointments_doctor_slot_active` on `(doctor_id, appointment_date, appointment_time) WHERE status <> 'cancelled'` prevents double-booking a doctor at the same date and time while allowing cancelled slots to be rebooked.
- **Check Constraints**: `CHECK (end_time > start_time)` on `doctors`, `CHECK (paid_amount <= total_amount)` and `CHECK (discount <= consultation_fee + additional_charges)` on `bills`, `CHECK (amount > 0)` on `payments`.
- **Automatic Timestamps**: Trigger function `set_updated_at()` updates `updated_at = NOW()` before every `UPDATE` on 8 core tables.

---

## 9. Authentication & Authorization

### Authentication ("Who are you?")
1. **Login**: [`LoginForm`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/auth/components/login-form.tsx) submits to [`loginAction`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/auth/actions.ts#L26-L55), which calls `signIn("credentials", { email, password, redirectTo: "/dashboard" })`.
2. **Verification**: [`src/lib/auth.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/auth.ts#L23-L57) validates inputs with Zod, queries `users` by `LOWER(email)`, checks `user.is_active`, and verifies the password using `bcrypt.compare(password, user.password_hash)`.
3. **Session Storage**: Configured in [`src/lib/auth.config.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/auth.config.ts#L8-L43) with `strategy: "jwt"` and `maxAge: 8 hours`. `jwt()` stores `userId` and `role` in the encrypted JWT cookie; `session()` exposes them on `session.user`.
4. **Logout**: [`logoutAction`](file:///c:/Users/User/Desktop/hospital-management-system/src/modules/auth/actions.ts#L91-L93) calls `signOut({ redirectTo: "/login" })`.

### Authorization ("What are you allowed to do?")
Security is enforced at **three layers** on the server (never just by hiding UI buttons):
1. **Edge Middleware** ([`src/middleware.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/middleware.ts)): Blocks unauthenticated access to `/dashboard/*`.
2. **Page Guards** (`requirePageAuth(allowedRoles)` in [`src/lib/rbac.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/rbac.ts#L34-L47)): Checks session and role before rendering any page.
3. **Action Guards** (`requireActionAuth(allowedRoles)` in [`src/lib/rbac.ts`](file:///c:/Users/User/Desktop/hospital-management-system/src/lib/rbac.ts#L53-L90)): Re-queries `users` in PostgreSQL to verify the user still exists and `is_active = TRUE`, then checks `allowedRoles`.
4. **Row-Level Scoping**: Doctors and patients are scoped via `getDoctorIdByUserId(user.id)` and `getPatientIdByUserId(user.id)` — e.g., in `createAppointmentAction`, if `user.role === "patient"`, the server ignores any client-submitted `patientId` and resolves it from the session user.

### Role Matrix

| Role | Allowed Modules & Capabilities | Restrictions |
| :--- | :--- | :--- |
| **Admin** | Full access to all modules (`/dashboard`, `users`, `departments`, `doctors`, `patients`, `appointments`, `medical-records`, `billing`, `reports`) | Cannot deactivate own account (`toggleUserStatusAction`) |
| **Receptionist** | Dashboard, `doctors` (view), `patients` (CRUD), `appointments` (book/confirm/cancel/reschedule), `billing` (generate bills, record payments) | Blocked from `users`, `departments`, `medical-records`, `reports`; cannot mark appointments `completed` |
| **Doctor** | Dashboard, `patients` (assigned only), `appointments` (assigned only), `medical-records` (view assigned & create consultations/prescriptions) | Blocked from `users`, `departments`, `doctors`, `billing`, `reports`; can only consult own non-cancelled appointments |
| **Patient** | Dashboard, `appointments` (own, can book & cancel non-completed), `medical-records` (own, view & print), `billing` (own invoices), `profile` (edit own details) | Blocked from `users`, `departments`, `doctors`, `patients`, `reports`; cannot confirm/reschedule appointments or record payments |

---

## 10. Application Modules Summary

| Module | Main Route(s) | Page Component | Key Child Components | Queries / Actions (`src/modules/...`) | DB Tables |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Dashboard** | `/dashboard` | `DashboardHomePage` | `StatCard` | `dashboard/queries.ts` | `patients`, `doctors`, `appointments`, `medical_records`, `bills` |
| **2. Users & Staff** | `/dashboard/users` | `AdminUsersPage` | `CreateStaffModal`, `CreateStaffForm`, `UserStatusButton` | `auth/queries.ts`, `auth/actions.ts` | `users`, `doctors`, `departments` |
| **3. Departments** | `/dashboard/departments` | `DepartmentsPage` | `DepartmentModal`, `DepartmentForm`, `DeleteDepartmentButton` | `departments/queries.ts`, `departments/actions.ts` | `departments`, `doctors` |
| **4. Doctors** | `/dashboard/doctors`, `/dashboard/doctors/[id]` | `DoctorsPage`, `DoctorDetailPage` | `EditDoctorModal`, `EditDoctorForm` | `doctors/queries.ts`, `doctors/actions.ts` | `doctors`, `users`, `departments` |
| **5. Patients** | `/dashboard/patients`, `/dashboard/patients/[id]`, `/dashboard/profile` | `PatientsPage`, `PatientDetailPage`, `PatientProfilePage` | `PatientModal`, `PatientForm` | `patients/queries.ts`, `patients/actions.ts` | `patients`, `appointments`, `medical_records` |
| **6. Appointments** | `/dashboard/appointments` | `AppointmentsPage` | `BookAppointmentModal`, `BookAppointmentForm`, `AppointmentRowActions`, `RescheduleAppointmentModal` | `appointments/queries.ts`, `appointments/actions.ts` | `appointments`, `patients`, `doctors`, `users`, `departments`, `medical_records` |
| **7. Medical Records** | `/dashboard/medical-records`, `/dashboard/medical-records/[id]` | `MedicalRecordsPage`, `MedicalRecordDetailPage` | `ConsultationModal`, `ConsultationForm`, `PrintButton` | `medical-records/queries.ts`, `medical-records/actions.ts` | `medical_records`, `prescriptions`, `prescription_items`, `appointments` |
| **8. Consultation** | `/dashboard/appointments/[id]/consult` | `ConsultAppointmentPage` | `ConsultationForm` | `medical-records/queries.ts`, `medical-records/actions.ts` | `appointments`, `patients`, `medical_records`, `prescriptions`, `prescription_items` |
| **9. Billing & Payments** | `/dashboard/billing`, `/dashboard/billing/[id]` | `BillingPage`, `BillDetailPage` | `GenerateBillModal`, `RecordPaymentModal`, `PrintReceiptButton` | `billing/queries.ts`, `billing/actions.ts` | `bills`, `payments`, `appointments`, `patients`, `doctors` |
| **10. Reports** | `/dashboard/reports` | `ReportsPage` | `ReportsCharts`, `StatCard` | `reports/queries.ts` | `bills`, `payments`, `appointments`, `patients`, `departments`, `doctors` |

---

## 11. Main Hospital Workflow

**End-to-End Flow: Receptionist → Patient → Appointment → Doctor → Consultation → Prescription → Patient Print**

```mermaid
sequenceDiagram
    actor R as Receptionist
    actor D as Doctor
    actor P as Patient
    participant UI as Next.js Pages & Forms
    participant SA as Server Actions
    participant DB as PostgreSQL

    R->>UI: 1. Submit PatientForm (/dashboard/patients)
    UI->>SA: createPatientAction()
    SA->>DB: INSERT patients + UPDATE patient_code (PAT-XXXXX)

    R->>UI: 2. Submit BookAppointmentForm (/dashboard/appointments)
    UI->>SA: createAppointmentAction()
    SA->>DB: INSERT appointments (status='pending')

    D->>UI: 3. Open /dashboard/appointments -> Click Consult
    UI->>DB: 4. ConsultAppointmentPage loads patient & getPatientClinicalHistory()
    D->>UI: 5. Fill symptoms, diagnosis & prescription items
    UI->>SA: createConsultationAction()
    SA->>DB: BEGIN TRANSACTION
    SA->>DB: SELECT appointments FOR UPDATE (verify doctor_id)
    SA->>DB: INSERT medical_records
    SA->>DB: INSERT prescriptions + prescription_items
    SA->>DB: UPDATE appointments SET status = 'completed'
    SA->>DB: COMMIT

    P->>UI: 6. Open /dashboard/medical-records/[id]
    UI->>DB: getMedicalRecordDetail(recordId, patientId)
    P->>UI: 7. Click PrintButton -> window.print()
```

### Step-by-Step Code Mapping
1. **Receptionist registers patient**: `PatientModal` → `createPatientAction` → `createWalkInPatient` (`patients` table). Auth: `["admin", "receptionist"]`.
2. **Receptionist books appointment**: `BookAppointmentModal` → `createAppointmentAction` → `createAppointment` (`appointments` table, guarded by `uq_appointments_doctor_slot_active`). Auth: `["admin", "receptionist", "patient"]`.
3. **Doctor views assigned appointments**: `AppointmentsPage` resolves `doctorId = await getDoctorIdByUserId(user.id)` and calls `listAppointments({ doctorId })`.
4. **Doctor opens patient profile / consultation**: `PatientDetailPage` (`/dashboard/patients/[id]`) or `ConsultAppointmentPage` (`/dashboard/appointments/[id]/consult`) calls `getAppointmentForConsultation(appointmentId, doctorId)` and `getPatientClinicalHistory(patientId)`.
5. **Doctor records consultation & prescription**: `ConsultationForm` serializes medication rows into hidden `itemsJson` and submits to `createConsultationAction`. `createConsultationWithPrescription` runs a PostgreSQL transaction (`BEGIN` → `SELECT ... FOR UPDATE` → `INSERT medical_records` → `INSERT prescriptions` → loop `INSERT prescription_items` → `UPDATE appointments SET status = 'completed'` → `COMMIT`).
6. **Patient views & prints prescription**: `MedicalRecordDetailPage` (`/dashboard/medical-records/[id]`) calls `getMedicalRecordDetail({ recordId, patientId })` (strictly filtering `mr.patient_id = $2`). `PrintButton` triggers `window.print()`, with `print:hidden` hiding navigation buttons.

---

## 12. Deployment Architecture

```mermaid
flowchart LR
    B["Browser (HTTPS)"] --> V["Vercel Edge / Middleware (src/middleware.ts)"]
    V --> N["Next.js Server Components & Actions (Node.js Serverless)"]
    N --> P["pg Pool (src/lib/db.ts, max: 5, SSL)"]
    P --> DB["Neon PostgreSQL (Production) / Local PostgreSQL (Dev)"]
```

- **Local Development**: Runs via `npm run dev` on `localhost:3000`. Database connection string is read from `.env.local` (`DATABASE_URL`), with `ssl: false` detected automatically for `localhost`/`127.0.0.1` in `src/lib/db.ts`.
- **Production (Vercel + Neon)**:
  - `next build` compiles Server Components, Client Components, and Server Actions.
  - `DATABASE_URL` and `AUTH_SECRET` are stored in Vercel Environment Variables — never committed to Git or exposed to the browser (since `db.ts` is only imported by server files).
  - `createPool()` sets `max: 5` in production and enables SSL (`{ rejectUnauthorized: false }`) for Neon's pooled connection string.

---

## 13. Important Code Examples

### Example 1: Parameterized SQL & Transaction (`src/lib/db.ts`)
```ts
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
```
- **Why it matters**: Guarantees atomicity — if creating a `prescription_item` fails during a consultation, the `medical_record` and `appointment` status update are rolled back so the database is never left half-written.

### Example 2: Server-Side RBAC Guard (`src/lib/rbac.ts`)
```ts
export async function requireActionAuth(
  allowedRoles?: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) throw new Error("Authentication required.");

  const dbResult = await query<{ id: number; email: string; full_name: string; role: UserRole; is_active: boolean }>(
    `SELECT id, email, full_name, role, is_active FROM users WHERE id = $1 LIMIT 1`,
    [sessionUser.id]
  );
  const dbUser = dbResult.rows[0];
  if (!dbUser || !dbUser.is_active) throw new Error("Account is inactive or no longer exists.");
  if (allowedRoles && !allowedRoles.includes(dbUser.role)) {
    throw new Error("You do not have permission to perform this action.");
  }
  return { id: dbUser.id, email: dbUser.email, name: dbUser.full_name, role: dbUser.role };
}
```
- **Why it matters**: Even if an admin deactivates a staff member's account while their 8-hour JWT is still valid, `requireActionAuth` catches `is_active = false` in PostgreSQL before any mutation runs.

### Example 3: Dynamic Route + Parallel Data Fetching (`src/app/(dashboard)/dashboard/patients/[id]/page.tsx`)
```ts
const [{ appointments }, clinicalHistory] = await Promise.all([
  listAppointments({ patientId: patient.id, doctorId, page: 1, pageSize: 20 }),
  canViewClinical ? getPatientClinicalHistory(patient.id) : Promise.resolve([]),
]);
```
- **Why it matters**: Runs two independent SQL queries concurrently with `Promise.all` and skips clinical history completely for receptionists (`canViewClinical = false`).

---

## 14. Team Presentation Script

### A. 5-Minute Introduction
> "Our Hospital Management System is a full-stack web application built with **Next.js App Router, TypeScript, Tailwind CSS, Auth.js, and PostgreSQL using raw SQL via `pg`**. Instead of maintaining a separate React frontend and Express backend, Next.js gives us both in one codebase: Server Components fetch data directly from PostgreSQL on the server, and Server Actions handle form submissions securely. The system supports four roles — Admin, Receptionist, Doctor, and Patient — covering user management, departments, doctors, patients, appointments, consultations with prescriptions, billing/payments, and analytics."

### B. 15-Minute Code Structure Walkthrough
1. Open `database/schema.sql` — show the 10 normalized tables, foreign keys, `uq_appointments_doctor_slot_active` index, and `set_updated_at` trigger.
2. Open `src/lib/` — show `db.ts` (pool + `withTransaction`), `auth.ts` (Credentials + `bcrypt`), `rbac.ts` (`requirePageAuth` & `requireActionAuth`), and `navigation.ts`.
3. Open `src/app/(dashboard)/layout.tsx` — show how one layout protects all `/dashboard/*` pages and renders `DashboardShell`.
4. Open `src/modules/patients/` — show the 4-file module pattern: `schemas.ts` (Zod), `queries.ts` (SQL), `actions.ts` (Server Actions), and `components/` (Client UI).

### C. 15-Minute Technical Walkthrough (Patient Registration & Appointment Booking)
1. Trace `PatientModal` → `PatientForm` (`useActionState`) → `createPatientAction` → `requireActionAuth` → `patientSchema.safeParse` → `createWalkInPatient` (`withTransaction` generating `PAT-XXXXX`) → `revalidatePath`.
2. Trace `BookAppointmentModal` → `createAppointmentAction` → `createAppointment` → explain how `isUniqueSlotViolation` catches PostgreSQL error `23505` from `uq_appointments_doctor_slot_active` and shows a friendly message instead of crashing.

### D. 10-Minute Database Walkthrough
1. Show `src/lib/db.ts` (`getPool`, `query`, `withTransaction`).
2. Explain parameterized queries (`$1, $2`) and why we never concatenate strings into SQL.
3. Walk through the ER diagram: `users` → `doctors`/`patients` → `appointments` → `medical_records` → `prescriptions` → `prescription_items`, plus `appointments` → `bills` → `payments`.

### E. 10-Minute Workflow Walkthrough (Doctor → Patient → Appointment → Consultation → Prescription)
1. Walk through `ConsultAppointmentPage` (`/dashboard/appointments/[id]/consult`), showing how it loads `getAppointmentForConsultation` and `getPatientClinicalHistory`.
2. Show `ConsultationForm` serializing dynamic medication rows into `itemsJson`.
3. Show `createConsultationWithPrescription` in `src/modules/medical-records/queries.ts` executing 4 SQL operations atomically inside `withTransaction` (`SELECT ... FOR UPDATE`, `INSERT medical_records`, `INSERT prescriptions` + `prescription_items`, `UPDATE appointments`).
4. Show `MedicalRecordDetailPage` (`/dashboard/medical-records/[id]`) where the patient views and prints the prescription.

---

## 15. 25+ Technical Questions & Answers

1. **Why did we choose Next.js?**
   It unifies frontend UI and backend server logic in one TypeScript codebase, supports Server Components for fast server-rendered pages, and eliminates manual REST API boilerplate via Server Actions.
2. **Why are we not using Express separately?**
   Next.js Server Components replace `GET` endpoints for page data, Server Actions replace `POST/PUT` endpoints for mutations, and Route Handlers (`api/auth/[...nextauth]/route.ts`) handle any needed HTTP endpoints.
3. **Why raw SQL (`pg`) instead of Prisma?**
   Raw SQL gives us full control over joins, partial unique indexes (`WHERE status <> 'cancelled'`), `FOR UPDATE` row locks, and transactions, with zero ORM overhead and full transparency for our semester project.
4. **What is the App Router?**
   Next.js's file-based routing system inside `src/app/` where folders define URL paths, `page.tsx` defines routes, and `layout.tsx` defines shared UI wrappers.
5. **What is a Server Component?**
   A React component (default in `src/app/`) that runs exclusively on the server. It can `await` database queries directly and never sends its code or DB credentials to the browser.
6. **What is a Client Component?**
   A component marked with `"use client"` at the top (like `PatientForm` or `DashboardShell`) that runs in the browser so it can use hooks (`useState`, `useEffect`, `useActionState`) and event handlers (`onClick`).
7. **What is a Route Group like `(dashboard)`?**
   A folder in parentheses that groups routes under a shared `layout.tsx` without adding `(dashboard)` to the URL.
8. **How do dynamic routes like `[id]` work?**
   `[id]` captures URL segments (e.g., `/dashboard/patients/5`) and passes `{ id: "5" }` via `params` to the page component.
9. **How does `layout.tsx` work?**
   It wraps all child `page.tsx` files in its directory and sub-directories, persisting across page navigations without re-mounting.
10. **How does authentication work?**
    Auth.js (`src/lib/auth.ts`) checks email/password against PostgreSQL `users` using `bcrypt.compare`, then issues an HTTP-only JWT session cookie valid for 8 hours.
11. **How do we prevent unauthorized access?**
    Three layers: `src/middleware.ts` (blocks unauthenticated `/dashboard/*`), `requirePageAuth(roles)` (checks role before rendering pages), and `requireActionAuth(roles)` (re-verifies `is_active` in PostgreSQL before any mutation).
12. **Why isn't hiding a button in the frontend enough?**
    A user can still call a Server Action or URL directly. Server-side checks in `requirePageAuth` and `requireActionAuth` guarantee unauthorized requests are rejected even if the UI is bypassed.
13. **How does a form save data?**
    The Client Component form submits `FormData` to a `"use server"` Server Action via `useActionState`. The Server Action checks auth, validates with Zod, runs a parameterized SQL `INSERT`/`UPDATE`, and calls `revalidatePath()`.
14. **How does PostgreSQL communicate with Next.js?**
    Through a shared `pg.Pool` in `src/lib/db.ts` using `process.env.DATABASE_URL`.
15. **What is connection pooling and why do we use `globalThis.__hmsPgPool`?**
    A pool reuses open database connections instead of opening a new TCP/SSL connection per query. Storing it on `globalThis` prevents Next.js dev hot-reloading from creating leaked pools.
16. **How do we prevent SQL injection?**
    Every query uses parameterized placeholders (`$1, $2`) passed as an array to `pool.query(text, params)` — user input is never interpolated into SQL strings.
17. **What happens when a doctor creates a prescription?**
    `createConsultationWithPrescription` runs a PostgreSQL transaction that locks the appointment (`FOR UPDATE`), inserts into `medical_records`, inserts into `prescriptions` and `prescription_items`, and marks the appointment `completed`.
18. **How do we prevent double-booking a doctor?**
    PostgreSQL enforces a partial unique index `uq_appointments_doctor_slot_active` on `(doctor_id, appointment_date, appointment_time) WHERE status <> 'cancelled'`. `createAppointmentAction` catches error code `23505` and returns a clear error.
19. **How is monetary math protected in Billing?**
    Monetary columns use `NUMERIC(10, 2)` in PostgreSQL with `CHECK` constraints (`paid_amount <= total_amount`), and `recordPaymentForBill` locks the bill row with `FOR UPDATE` inside a transaction.
20. **How does search & pagination work on `/dashboard/patients`?**
    The filter form uses `method="GET"` to update URL query parameters (`?search=...&gender=...&page=2`). `PatientsPage` reads `searchParams` on the server and passes `LIMIT` and `OFFSET` to `listPatients()`.
21. **How does Zod fit into our architecture?**
    Every `actions.ts` file validates incoming `FormData` with a Zod schema from `schemas.ts` (`safeParse`) before touching the database.
22. **What is `revalidatePath()`?**
    A Next.js function called after mutations (e.g., `revalidatePath("/dashboard/patients")`) to purge cached server data so the next render shows fresh database rows.
23. **How can a doctor only see their own patients?**
    `PatientsPage` calls `getDoctorIdByUserId(user.id)` and passes `doctorId` to `listPatients()`, which adds an `EXISTS (SELECT 1 FROM appointments ...)` filter.
24. **How does a patient view and print their prescription?**
    `MedicalRecordDetailPage` scopes `getMedicalRecordDetail` by `patientId` (from the session, never the URL), and `PrintButton` calls `window.print()`.
25. **How does deployment work on Vercel + Neon?**
    `DATABASE_URL` and `AUTH_SECRET` are set in Vercel environment variables; `src/lib/db.ts` automatically enables SSL and caps pool size to `5` in production.

---

## 16. Final Revision Cheat Sheet

- **DB Entry Point**: `src/lib/db.ts` → `getPool()`, `query()`, `withTransaction()`
- **Auth Entry Points**: `src/middleware.ts` → `src/lib/auth.config.ts` → `src/lib/auth.ts`
- **RBAC Entry Points**: `src/lib/rbac.ts` → `requirePageAuth()`, `requireActionAuth()`, `getDoctorIdByUserId()`, `getPatientIdByUserId()`
- **Module Pattern**: `src/modules/<name>/{schemas.ts, queries.ts, actions.ts, components/}`
- **Core Clinical Chain**: `users` → `patients`/`doctors` → `appointments` → `medical_records` → `prescriptions` → `prescription_items`
- **Core Billing Chain**: `appointments` → `bills` → `payments`
- **Key Golden Rule**: **Auth + Zod + Parameterized SQL always run on the server, never in Client Components.**
