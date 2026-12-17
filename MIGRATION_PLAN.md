# Hospital Management System — Migration Plan (Next.js → HTML/Tailwind/Vanilla JS + Express.js)

> **Phase 1 Deliverable — Codebase Audit & Migration Mapping**
> Existing Next.js files remain untouched and runnable until Phase 7 cleanup. The existing PostgreSQL database schema and data will **never** be dropped, truncated, or reset.

---

## 1. Existing Codebase Audit Summary

### 1.1 Existing Pages (`src/app/`)
| Existing Next.js File | Route | Roles Allowed | Key Functionality |
| :--- | :--- | :--- | :--- |
| `src/app/page.tsx` | `/` | Public | Landing card; redirects to `/dashboard` if authenticated |
| `src/app/(auth)/login/page.tsx` | `/login` | Public | Email/password login (`LoginForm`), `?registered=1` banner |
| `src/app/(auth)/register/page.tsx` | `/register` | Public | Patient self-registration (`RegisterForm`) |
| `src/app/(dashboard)/layout.tsx` | `/dashboard/*` | Authenticated | Wraps all dashboard pages in `DashboardShell` |
| `src/app/(dashboard)/dashboard/page.tsx` | `/dashboard` | All 4 roles | Role-specific KPIs (`StatCard`), welcome banner, quick links |
| `src/app/(dashboard)/dashboard/users/page.tsx` | `/dashboard/users` | `admin` | Staff list, create staff modal, activate/deactivate user |
| `src/app/(dashboard)/dashboard/departments/page.tsx` | `/dashboard/departments` | `admin` | Department list with doctor counts, add/edit/delete |
| `src/app/(dashboard)/dashboard/doctors/page.tsx` | `/dashboard/doctors` | `admin`, `receptionist` | Search/filter doctors, pagination, edit modal (admin) |
| `src/app/(dashboard)/dashboard/doctors/[id]/page.tsx` | `/dashboard/doctors/[id]` | `admin`, `receptionist` | Doctor profile details + inline edit form |
| `src/app/(dashboard)/dashboard/patients/page.tsx` | `/dashboard/patients` | `admin`, `receptionist`, `doctor` | Search/gender filter, pagination, add/edit modal (admin/receptionist), doctor scoped to assigned patients |
| `src/app/(dashboard)/dashboard/patients/[id]/page.tsx` | `/dashboard/patients/[id]` | `admin`, `receptionist`, `doctor` | Patient demographics, appointment history, clinical history (admin/doctor only) |
| `src/app/(dashboard)/dashboard/profile/page.tsx` | `/dashboard/profile` | `patient` | Patient self-service profile update |
| `src/app/(dashboard)/dashboard/appointments/page.tsx` | `/dashboard/appointments` | All 4 roles | Search/status/date filter, pagination, book modal, row actions (confirm/cancel/reschedule/consult) |
| `src/app/(dashboard)/dashboard/appointments/[id]/consult/page.tsx` | `/dashboard/appointments/[id]/consult` | `doctor` | Patient summary, prior clinical history, consultation & dynamic prescription form |
| `src/app/(dashboard)/dashboard/medical-records/page.tsx` | `/dashboard/medical-records` | `admin`, `doctor`, `patient` | Search/pagination, consultation modal (doctor), scoped by role |
| `src/app/(dashboard)/dashboard/medical-records/[id]/page.tsx` | `/dashboard/medical-records/[id]` | `admin`, `doctor`, `patient` | Clinical notes, prescription items table, `PrintButton` |
| `src/app/(dashboard)/dashboard/billing/page.tsx` | `/dashboard/billing` | `admin`, `receptionist`, `patient` | Search/status filter, pagination, generate bill modal (admin/receptionist), scoped by role |
| `src/app/(dashboard)/dashboard/billing/[id]/page.tsx` | `/dashboard/billing/[id]` | `admin`, `receptionist`, `patient` | Invoice breakdown, payment history, record payment modal, `PrintReceiptButton` |
| `src/app/(dashboard)/dashboard/reports/page.tsx` | `/dashboard/reports` | `admin` | Financial/operational summary cards, 3 Recharts bar charts, department breakdown table |

### 1.2 Shared UI & Design Tokens
- **Sidebar**: Dark navy (`#0e1b33`), brand header (`HMS Portal` / `Hospital System`), active gradient (`from-[#1d6fe8] to-[#175cd3]`), bottom user menu + role badge + sign out.
- **Topbar**: White (`bg-white border-b border-slate-200/80`), `City Care Hospital` / `Better Care. Healthier Tomorrow.`, `Ctrl+K` quick search, notifications popover, user profile dropdown.
- **Canvas & Cards**: Background `#f4f7fb`, white cards with `rounded-xl border border-slate-200`, `Badge` variants (`default`, `info`, `success`, `warning`, `danger`), `Dialog` & `AlertDialog` modals.
- **Formatting Utilities** (`src/lib/utils.ts`): Currency formatted as `PKR` (`en-PK`), dates formatted via `en-PK` (`short` month, numeric day/year).

### 1.3 Existing Database Transactions (`src/lib/db.ts` → `withTransaction`)
1. `createPatientAccount` (`src/modules/auth/queries.ts`): `INSERT users` → `INSERT patients` (`TMP-...`) → `UPDATE patients` (`PAT-XXXXX`).
2. `createStaffAccount` (`src/modules/auth/queries.ts`): `INSERT users` → conditional `INSERT doctors` if `role === "doctor"`.
3. `createWalkInPatient` (`src/modules/patients/queries.ts`): `INSERT patients` (`TMP-...`) → `UPDATE patients` (`PAT-XXXXX`).
4. `createConsultationWithPrescription` (`src/modules/medical-records/queries.ts`): `SELECT appointments FOR UPDATE` (ownership & status check) → `INSERT medical_records` → `INSERT prescriptions` + loop `INSERT prescription_items` → `UPDATE appointments SET status = 'completed'`.
5. `createBillForAppointment` (`src/modules/billing/queries.ts`): `SELECT appointments FOR UPDATE OF a` → compute fee/discount → `INSERT bills` (`TMP-...`) → `UPDATE bills` (`INV-XXXXX`).
6. `recordPaymentForBill` (`src/modules/billing/queries.ts`): `SELECT bills FOR UPDATE` → validate remaining balance → `INSERT payments` → `UPDATE bills` (`paid_amount`, `status`).

---

## 2. Target Client-Server Architecture

```text
Browser (HTML5 + Tailwind CSS + Vanilla JS ES6 Modules)
   │  fetch("/api/...", { credentials: "include", headers: { "X-CSRF-Token": ... } })
   ▼
Express.js Backend (backend/src/app.js)
   ├── Static Frontend Serving (during local dev / unified hosting)
   ├── express-session (HTTP-only cookie, connect-pg-simple store in PostgreSQL)
   ├── CSRF Protection (double-submit / synchronizer token for state-changing requests)
   ├── authenticateUser & authorizeRoles([...]) Middleware
   ├── Zod Validation Middleware (validate.js)
   ├── Module Routers → Controllers → Services (parameterized SQL + withTransaction)
   └── Centralized Error Handler (error-handler.js)
   ▼
Existing PostgreSQL Database (pg.Pool — Local & Neon SSL supported)
```

---

## 3. Frontend Migration Mapping (`frontend/`)

| Next.js Page / Component | New HTML Page (`frontend/pages/...`) | New JS Module (`frontend/js/modules/...`) |
| :--- | :--- | :--- |
| `src/app/page.tsx` | `pages/index.html` (or redirect to `login.html` / `dashboard/index.html`) | `js/core/auth.js` |
| `LoginPage` + `LoginForm` | `pages/auth/login.html` | `js/modules/auth.js` |
| `RegisterPage` + `RegisterForm` | `pages/auth/register.html` | `js/modules/auth.js` |
| `DashboardLayout` + `DashboardShell` | Shared injection via `js/core/sidebar.js` & `components/sidebar.html`, `components/header.html` | `js/core/navigation.js`, `js/core/sidebar.js` |
| `DashboardHomePage` | `pages/dashboard/index.html` | `js/modules/dashboard.js` |
| `AdminUsersPage` + `CreateStaffModal` + `UserStatusButton` | `pages/dashboard/users.html` | `js/modules/users.js` |
| `DepartmentsPage` + `DepartmentModal` + `DeleteDepartmentButton` | `pages/dashboard/departments.html` | `js/modules/departments.js` |
| `DoctorsPage` + `EditDoctorModal` | `pages/dashboard/doctors.html` | `js/modules/doctors.js` |
| `DoctorDetailPage` + `EditDoctorForm` | `pages/dashboard/doctor-detail.html?id=...` | `js/modules/doctors.js` |
| `PatientsPage` + `PatientModal` | `pages/dashboard/patients.html` | `js/modules/patients.js` |
| `PatientDetailPage` | `pages/dashboard/patient-detail.html?id=...` | `js/modules/patients.js` |
| `PatientProfilePage` | `pages/dashboard/profile.html` | `js/modules/patients.js` |
| `AppointmentsPage` + `BookAppointmentModal` + `RescheduleAppointmentModal` + `AppointmentRowActions` | `pages/dashboard/appointments.html` | `js/modules/appointments.js` |
| `ConsultAppointmentPage` + `ConsultationForm` | `pages/dashboard/consultation.html?id=...` | `js/modules/consultations.js` |
| `MedicalRecordsPage` + `ConsultationModal` | `pages/dashboard/medical-records.html` | `js/modules/medical-records.js` |
| `MedicalRecordDetailPage` + `PrintButton` | `pages/dashboard/medical-record-detail.html?id=...` | `js/modules/medical-records.js` |
| `BillingPage` + `GenerateBillModal` | `pages/dashboard/billing.html` | `js/modules/billing.js` |
| `BillDetailPage` + `RecordPaymentModal` + `PrintReceiptButton` | `pages/dashboard/bill-detail.html?id=...` | `js/modules/billing.js` |
| `ReportsPage` + `ReportsCharts` (Recharts → Chart.js CDN/bundle) | `pages/dashboard/reports.html` | `js/modules/reports.js` |

### Shared Frontend Core (`frontend/js/core/`)
- `api.js`: Fetch wrapper (`get`, `post`, `put`, `patch`, `del`), automatic `credentials: "include"`, CSRF header attachment, `401` redirect to `/pages/auth/login.html`, structured error parsing.
- `auth.js`: `getCurrentUser()`, `requireAuth(allowedRoles)`, `logout()`.
- `navigation.js`: Mirrors `DASHBOARD_NAV_ITEMS` & `getNavItemsForRole(role)`.
- `sidebar.js`: Renders sidebar + topbar, highlights active route, handles mobile drawer, `Ctrl+K` quick search, notifications popover, profile dropdown.
- `modal.js`: Reusable modal open/close, backdrop click, Escape key, `ConfirmDialog` equivalent.
- `notifications.js`: Toast/banner success & error alerts.
- `utils.js`: `formatCurrency` (`PKR`), `formatDate` (`en-PK`), HTML escaping (`escapeHtml` to prevent XSS when rendering innerHTML), pagination renderer.

---

## 4. Backend REST API Mapping (`backend/src/modules/`)

### 4.1 Auth & Users (`/api/auth`, `/api/users`)
| Method & Endpoint | Source Next.js Action / Query | Roles | Notes |
| :--- | :--- | :--- | :--- |
| `GET /api/auth/csrf` | New (Express CSRF) | Public | Issues CSRF token for state-changing requests |
| `POST /api/auth/login` | `loginAction` | Public | Validates Zod, verifies `bcrypt.compare` & `is_active`, calls `req.session.regenerate()` |
| `POST /api/auth/register` | `registerPatientAction` | Public | Transaction: `users` + `patients` (`PAT-XXXXX`) |
| `POST /api/auth/logout` | `logoutAction` | Auth | Destroys session & clears cookie |
| `GET /api/auth/me` | `getSessionUser` | Auth | Returns `{ id, email, name, role }` (re-verified from DB) |
| `GET /api/users` | `listUsers` | `admin` | Lists all users |
| `POST /api/users` | `createStaffUserAction` | `admin` | Transaction: `users` + conditional `doctors` |
| `PATCH /api/users/:id/status` | `toggleUserStatusAction` | `admin` | Prevents self-deactivation |

### 4.2 Dashboard (`/api/dashboard`)
| Method & Endpoint | Source Query | Roles |
| :--- | :--- | :--- |
| `GET /api/dashboard/stats` | `getAdminOverviewStats` / `getReceptionistOverviewStats` / `getDoctorOverviewStats` / `getPatientOverviewStats` | All 4 (dispatched by `req.user.role`) |

### 4.3 Departments (`/api/departments`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/departments` | `listDepartmentsWithCounts` | `admin`, `receptionist` (options needed for doctors/staff) |
| `POST /api/departments` | `createDepartmentAction` | `admin` |
| `PUT /api/departments/:id` | `updateDepartmentAction` | `admin` |
| `DELETE /api/departments/:id` | `deleteDepartmentAction` | `admin` (blocks if `countDoctorsInDepartment > 0`) |

### 4.4 Doctors (`/api/doctors`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/doctors` | `listDoctors` (search, `departmentId`, pagination) | `admin`, `receptionist` |
| `GET /api/doctors/options` | `listActiveDoctorOptions` | `admin`, `receptionist`, `patient` |
| `GET /api/doctors/:id` | `getDoctorById` | `admin`, `receptionist` |
| `PUT /api/doctors/:id` | `updateDoctorAction` | `admin` |

### 4.5 Patients (`/api/patients`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/patients` | `listPatients` (doctor scoped via `appointments`) | `admin`, `receptionist`, `doctor` |
| `GET /api/patients/options` | `listPatientOptions` | `admin`, `receptionist` |
| `GET /api/patients/me` | `getPatientById(patientId)` | `patient` |
| `PUT /api/patients/me` | `updateOwnProfileAction` | `patient` |
| `GET /api/patients/:id` | `getPatientById` + appointments + conditional `getPatientClinicalHistory` | `admin`, `receptionist`, `doctor` |
| `POST /api/patients` | `createPatientAction` | `admin`, `receptionist` (transaction `PAT-XXXXX`) |
| `PUT /api/patients/:id` | `updatePatientAction` | `admin`, `receptionist` |

### 4.6 Appointments (`/api/appointments`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/appointments` | `listAppointments` (scoped for `doctor` & `patient`) | All 4 |
| `POST /api/appointments` | `createAppointmentAction` (catches PG `23505` slot conflict) | `admin`, `receptionist`, `patient` |
| `PATCH /api/appointments/:id/status` | `updateAppointmentStatusAction` (role transition rules preserved) | `admin`, `receptionist`, `patient` |
| `PATCH /api/appointments/:id/reschedule` | `rescheduleAppointmentAction` | `admin`, `receptionist` |

### 4.7 Medical Records & Consultations (`/api/medical-records`, `/api/consultations`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/medical-records` | `listMedicalRecords` (scoped for `doctor` & `patient`) | `admin`, `doctor`, `patient` |
| `GET /api/medical-records/:id` | `getMedicalRecordDetail` (scoped for `doctor` & `patient`) | `admin`, `doctor`, `patient` |
| `GET /api/consultations/pending` | `listConsultableAppointmentsForDoctor` | `doctor` |
| `GET /api/consultations/appointment/:id` | `getAppointmentForConsultation` + `getPatientClinicalHistory` | `doctor` |
| `POST /api/consultations` | `createConsultationAction` (4-step transaction) | `doctor` |

### 4.8 Billing & Payments (`/api/bills`)
| Method & Endpoint | Source Action / Query | Roles |
| :--- | :--- | :--- |
| `GET /api/bills` | `listBills` (scoped for `patient`) | `admin`, `receptionist`, `patient` |
| `GET /api/bills/billable-appointments` | `listBillableAppointments` | `admin`, `receptionist` |
| `GET /api/bills/:id` | `getBillDetail` (scoped for `patient`) | `admin`, `receptionist`, `patient` |
| `POST /api/bills` | `generateBillAction` (transaction `INV-XXXXX`) | `admin`, `receptionist` |
| `POST /api/bills/:id/payments` | `recordPaymentAction` (transaction + `FOR UPDATE`) | `admin`, `receptionist` |

### 4.9 Reports (`/api/reports`)
| Method & Endpoint | Source Query | Roles |
| :--- | :--- | :--- |
| `GET /api/reports` | `getReportsData` | `admin` |

---

## 5. Authentication, Session & Security Architecture

- **Session Store**: `express-session` backed by `connect-pg-simple` (using our existing `pg.Pool` and auto-creating/using a `user_sessions` table, or configurable store) so sessions persist across server restarts and never rely on Express `MemoryStore`.
- **Cookie Settings**: `httpOnly: true`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, `maxAge: 8 * 60 * 60 * 1000` (8 hours, matching Auth.js `authConfig`).
- **Session Fixation Prevention**: `req.session.regenerate(...)` called on login before writing `userId` and `role` to `req.session`.
- **CSRF Protection**: Token stored in session and exposed via `GET /api/auth/csrf`; validated on all `POST`, `PUT`, `PATCH`, `DELETE` routes via middleware.
- **RBAC Middleware**:
  - `authenticateUser`: Reads `req.session.userId`, queries `users` in PostgreSQL to verify existence and `is_active = TRUE`, attaches `req.user` (`id`, `email`, `name`, `role`). Returns `401` otherwise.
  - `authorizeRoles(...roles)`: Checks `roles.includes(req.user.role)`. Returns `403` otherwise.
  - **Row-level ownership**: Services resolve `doctorId` or `patientId` from `req.user.id` (`getDoctorIdByUserId`, `getPatientIdByUserId`) and never trust client-supplied IDs.

---

## 6. Phased Implementation Sequence

1. **Phase 1: Codebase Audit** *(Current)* — Create `MIGRATION_PLAN.md` and get approval.
2. **Phase 2: Project Foundation** — Scaffold `backend/` (`express`, `pg`, `bcryptjs`, `express-session`, `connect-pg-simple`, `zod`, `dotenv`, `cors`/`helmet`) and `frontend/` (Tailwind CSS CLI build, `api.js`, static serving from Express). Verify DB connectivity without altering existing tables.
3. **Phase 3: Authentication & Authorization** — Implement `/api/auth/*`, `authenticateUser`, `authorizeRoles`, CSRF middleware, `login.html`, `register.html`. Test all 4 roles.
4. **Phase 4: Shared Frontend Components** — Implement `sidebar.html`/`sidebar.js`, `header.html`, `modal.js`, `notifications.js`, `pagination.html`, `utils.js` matching existing Next.js UI.
5. **Phase 5: Module-by-Module Migration** — Migrate & verify in order:
   1. Dashboard → 2. Departments → 3. Users & Staff → 4. Doctors → 5. Patients → 6. Appointments → 7. Medical Records → 8. Consultations & Prescriptions → 9. Billing & Payments → 10. Reports → 11. Patient Profile.
6. **Phase 6: Complete End-to-End Workflow & Security Testing** — Verify full clinical/billing lifecycle, slot conflict (`23505`), transactions, RBAC `401`/`403`, cross-patient/cross-doctor isolation, and print views.
7. **Phase 7: Cleanup** — Only after full verification: remove Next.js/React/Auth.js/TS files, update root `package.json` & `README.md`, keep `database/` untouched.
