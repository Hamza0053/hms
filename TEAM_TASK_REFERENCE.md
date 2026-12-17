# Hospital Management System — Team Task Distribution & Code Reference Guide

> **Note:** This reference is based strictly on the actual existing files, functions, endpoints, and PostgreSQL tables in the repository.

---

## Architecture Overview (Quick Reference for All Members)

- **Frontend:** HTML5 + Tailwind CSS (`frontend/css/input.css` → `frontend/css/output.css`) + Vanilla ES6 JavaScript (`frontend/js/core/` & `frontend/js/modules/`).
- **Backend:** Node.js + Express.js (`backend/src/app.js`, `backend/src/server.js`), Zod validation, `express-session` (`connect-pg-simple`), CSRF protection, and raw parameterized SQL via `pg`.
- **Database:** PostgreSQL (`database/schema.sql` — 10 canonical tables + `user_sessions` created by `connect-pg-simple`).
- **Module Pattern Note:** On the backend, `auth/` is split into `auth.routes.js`, `auth.controller.js`, `auth.service.js`, and `auth.schemas.js`. All other modules (`dashboard`, `users`, `departments`, `doctors`, `patients`, `appointments`, `medical-records`, `billing`, `reports`) keep their routes, Zod schemas, and SQL queries inside a single `<module>.routes.js` file.

---

## 1. Member 1 — Login, Authentication, Users, Departments & Dashboard

### File, Table & API Mapping

| Category | File Path / Name | Purpose |
| :--- | :--- | :--- |
| **Frontend** | `frontend/pages/index.html` | Public landing page with links to Sign In and Patient Registration |
| **Frontend** | `frontend/pages/auth/login.html` | Login page UI |
| **Frontend** | `frontend/pages/auth/register.html` | Patient self-registration page UI |
| **Frontend** | `frontend/pages/dashboard/index.html` | Role-based Dashboard home page shell |
| **Frontend** | `frontend/pages/dashboard/users.html` | Admin Users & Staff management page shell |
| **Frontend** | `frontend/pages/dashboard/departments.html` | Admin Departments management page shell |
| **Frontend** | `frontend/js/modules/auth.js` | Login and registration form submission logic (`initLoginPage`, `initRegisterPage`) |
| **Frontend** | `frontend/js/modules/dashboard.js` | Role-specific KPI cards and quick links (`initDashboardPage`) |
| **Frontend** | `frontend/js/modules/users.js` | Staff list, Create Staff modal, activate/deactivate toggle (`initUsersPage`) |
| **Frontend** | `frontend/js/modules/departments.js` | Department list, Add/Edit modal, delete confirmation (`initDepartmentsPage`) |
| **Frontend** | `frontend/css/input.css`, `frontend/css/output.css` | Shared Tailwind CSS source and compiled stylesheet |
| **Backend** | `backend/src/modules/auth/auth.routes.js` | Express router for `/api/auth/*` |
| **Backend** | `backend/src/modules/auth/auth.controller.js` | Request handlers (`getCsrfToken`, `login`, `register`, `logout`, `me`) |
| **Backend** | `backend/src/modules/auth/auth.service.js` | Credential verification (`bcrypt`) and transactional patient account creation |
| **Backend** | `backend/src/modules/auth/auth.schemas.js` | Zod schemas (`loginSchema`, `registerPatientSchema`) |
| **Backend** | `backend/src/modules/dashboard/dashboard.routes.js` | Role-dispatched KPI summary queries |
| **Backend** | `backend/src/modules/users/users.routes.js` | Staff listing, transactional staff/doctor creation, active status toggle |
| **Backend** | `backend/src/modules/departments/departments.routes.js` | Department CRUD + doctor-count check before deletion |
| **Backend** | `backend/src/middleware/authenticate.js` | `authenticateUser` session & `is_active` DB check; `getDoctorIdByUserId`, `getPatientIdByUserId` |
| **Backend** | `backend/src/middleware/authorize.js` | `authorizeRoles(...allowedRoles)` returning HTTP `403` |
| **Backend** | `backend/src/middleware/csrf.js` | `ensureCsrfToken`, `csrfProtection` |
| **Database** | `users` | Stores login credentials, `password_hash`, `role`, `is_active` |
| **Database** | `user_sessions` | Persistent `express-session` store managed by `connect-pg-simple` |
| **Database** | `departments` | Clinical department names and descriptions |
| **Database** | `doctors` | Queried/inserted when creating a `doctor` staff user or counting doctors in a department |
| **Database** | `patients` | Inserted during `/api/auth/register`; counted in dashboard KPIs |
| **Database** | `appointments`, `medical_records`, `bills` | Read-only `COUNT` / `SUM` aggregations in `/api/dashboard/stats` |
| **API** | `GET /api/auth/csrf` | Issues CSRF token stored in session |
| **API** | `POST /api/auth/login` | Authenticates user, regenerates session ID, sets `hms.sid` cookie |
| **API** | `POST /api/auth/register` | Public patient registration (`users` + `patients` transaction) |
| **API** | `POST /api/auth/logout` | Destroys session and clears cookie |
| **API** | `GET /api/auth/me` | Returns authenticated user (`id`, `email`, `name`, `role`) + CSRF token |
| **API** | `GET /api/dashboard/stats` | Returns role-specific dashboard statistics |
| **API** | `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id/status` | Admin-only user listing, staff creation, and activation/deactivation |
| **API** | `GET /api/departments`, `POST /api/departments`, `PUT /api/departments/:id`, `DELETE /api/departments/:id` | Department listing (`admin`, `receptionist`) and CRUD (`admin`) |

### Dependencies & Coordination
- **All Members** depend on `authenticateUser`, `authorizeRoles`, and `csrfProtection` built by Member 1.
- **Member 2 (Doctors)** depends on `POST /api/users` (creating doctor accounts) and `GET /api/departments` (department dropdowns).

### Important Functions to Understand
- **Backend:** `verifyUserCredentials`, `createPatientAccount` (`auth.service.js`); `login` (`auth.controller.js` — `req.session.regenerate`); `authenticateUser` (`authenticate.js`); `authorizeRoles` (`authorize.js`).
- **Frontend:** `initLoginPage`, `initRegisterPage` (`js/modules/auth.js`); `initDashboardPage` (`js/modules/dashboard.js`); `openCreateStaffModal`, `initUsersPage` (`js/modules/users.js`); `openDepartmentModal`, `initDepartmentsPage` (`js/modules/departments.js`).

---

## 2. Member 2 — Doctors & Patients Management

### File, Table & API Mapping

| Category | File Path / Name | Purpose |
| :--- | :--- | :--- |
| **Frontend** | `frontend/pages/dashboard/doctors.html` | Doctors directory page shell |
| **Frontend** | `frontend/pages/dashboard/doctor-detail.html` | Single doctor profile & schedule edit page shell |
| **Frontend** | `frontend/pages/dashboard/patients.html` | Patients list page shell |
| **Frontend** | `frontend/pages/dashboard/patient-detail.html` | Single patient profile, appointments & clinical history shell |
| **Frontend** | `frontend/pages/dashboard/profile.html` | Patient self-service profile edit page shell |
| **Frontend** | `frontend/js/modules/doctors.js` | Doctor search/filter, pagination, edit modal, detail view (`initDoctorsPage`, `initDoctorDetailPage`) |
| **Frontend** | `frontend/js/modules/patients.js` | Patient list, Add/Edit modal, detail view, own profile form (`initPatientsPage`, `initPatientDetailPage`, `initProfilePage`) |
| **Frontend** | `frontend/css/input.css`, `frontend/css/output.css` | Shared Tailwind CSS source and compiled stylesheet |
| **Backend** | `backend/src/modules/doctors/doctors.routes.js` | Doctor directory, active options, detail, and profile/schedule update |
| **Backend** | `backend/src/modules/patients/patients.routes.js` | Patient CRUD (no delete), options, own profile (`/me`), and detail with clinical history |
| **Backend** | `backend/src/middleware/authenticate.js` | `getDoctorIdByUserId`, `getPatientIdByUserId` for role-level scoping |
| **Database** | `doctors` | Doctor specialization, qualification, `consultation_fee`, `available_days`, `start_time`, `end_time` |
| **Database** | `patients` | Demographics, `patient_code` (`PAT-XXXXX`), blood group, emergency contact |
| **Database** | `users` | Joined for doctor name/email/phone/`is_active` |
| **Database** | `departments` | Joined for `department_name` on doctor queries and clinical history |
| **Database** | `appointments` | Used to scope doctors to their assigned patients (`EXISTS`) and show patient appointment history |
| **Database** | `medical_records`, `prescriptions`, `prescription_items` | Joined in `GET /api/patients/:id` for `admin` and `doctor` clinical history |
| **API** | `GET /api/doctors` | Paginated, searchable, department-filtered doctor list (`admin`, `receptionist`) |
| **API** | `GET /api/doctors/options` | Active doctor dropdown list (`admin`, `receptionist`, `patient`) |
| **API** | `GET /api/doctors/:id` | Single doctor details (`admin`, `receptionist`) |
| **API** | `PUT /api/doctors/:id` | Updates doctor department, fee, and schedule (`admin`) |
| **API** | `GET /api/patients` | Paginated, searchable patient list; `doctor` scoped to assigned patients (`admin`, `receptionist`, `doctor`) |
| **API** | `GET /api/patients/options` | Patient dropdown list (`admin`, `receptionist`) |
| **API** | `GET /api/patients/me`, `PUT /api/patients/me` | Patient self-service profile read & update (`patient`) |
| **API** | `GET /api/patients/:id` | Patient details + appointments + conditional clinical history (`admin`, `receptionist`, `doctor`) |
| **API** | `POST /api/patients`, `PUT /api/patients/:id` | Transactional walk-in patient creation (`PAT-XXXXX`) and updates (`admin`, `receptionist`) |

### Dependencies & Coordination
- **Member 1** provides `GET /api/departments` (for doctor department dropdowns) and `POST /api/users` (to create new doctor accounts).
- **Member 3 (Appointments)** calls `GET /api/doctors/options` and `GET /api/patients/options` when booking appointments.
- **Member 4 (Consultations)** links from `patient-detail.html` to `consultation.html?id=...` and `medical-record-detail.html?id=...`.

### Important Functions to Understand
- **Backend:** `updatePatientById` and `POST /api/patients` transaction (`patients.routes.js`); `updateDoctorSchema` time validation (`doctors.routes.js`).
- **Frontend:** `openEditDoctorModal`, `buildDoctorFormFields` (`js/modules/doctors.js`); `openPatientModal`, `buildPatientFieldsHtml`, `initPatientDetailPage`, `initProfilePage` (`js/modules/patients.js`).

---

## 3. Member 3 — Appointment Management

### File, Table & API Mapping

| Category | File Path / Name | Purpose |
| :--- | :--- | :--- |
| **Frontend** | `frontend/pages/dashboard/appointments.html` | Appointments list & filter page shell |
| **Frontend** | `frontend/js/modules/appointments.js` | Appointment table, filters, pagination, Book modal, Reschedule modal, Confirm/Cancel actions (`initAppointmentsPage`) |
| **Frontend** | `frontend/css/input.css`, `frontend/css/output.css` | Shared Tailwind CSS source and compiled stylesheet |
| **Backend** | `backend/src/modules/appointments/appointments.routes.js` | Appointment listing, booking, status updates, rescheduling, and `23505` conflict handling |
| **Backend** | `backend/src/middleware/authenticate.js` | `getDoctorIdByUserId`, `getPatientIdByUserId` for role scoping |
| **Database** | `appointments` | Core appointment slots, `status` (`pending`, `confirmed`, `completed`, `cancelled`), `reason`, `uq_appointments_doctor_slot_active` |
| **Database** | `patients` | Joined for `patient_name` & `patient_code` |
| **Database** | `doctors`, `users`, `departments` | Joined for `doctor_name`, `department_name`, `consultation_fee` |
| **Database** | `medical_records` | `LEFT JOIN` to check if an appointment already has a consultation (`medical_record_id`) |
| **API** | `GET /api/appointments` | Paginated, filtered list scoped by `doctor` or `patient` (all 4 roles) |
| **API** | `POST /api/appointments` | Books appointment; resolves `patientId` from session for `patient` role; catches `23505` double-booking (`admin`, `receptionist`, `patient`) |
| **API** | `PATCH /api/appointments/:id/status` | Updates status with role guards (`patient` can only cancel own non-completed; `receptionist` cannot mark `completed`) |
| **API** | `PATCH /api/appointments/:id/reschedule` | Reschedules non-completed/non-cancelled appointments (`admin`, `receptionist`) |

### Dependencies & Coordination
- **Member 2** provides `GET /api/doctors/options` and `GET /api/patients/options` used in `openBookModal` (`frontend/js/modules/appointments.js`).
- **Member 4** handles the `Consult / Prescribe` link (`consultation.html?id=...`) and `View Prescription` link (`medical-record-detail.html?id=...`) rendered in the appointments table.
- **Member 5** relies on appointment statuses (`confirmed`, `completed`) to determine billable appointments.

### Important Functions to Understand
- **Backend:** `isPgUniqueViolation(err, "uq_appointments_doctor_slot_active")` (`helpers.js` / `appointments.routes.js`); role-transition checks in `PATCH /api/appointments/:id/status`.
- **Frontend:** `openBookModal`, `openRescheduleModal`, `initAppointmentsPage` (`js/modules/appointments.js`).

---

## 4. Member 4 — Medical Records, Consultations & Prescriptions

### File, Table & API Mapping

| Category | File Path / Name | Purpose |
| :--- | :--- | :--- |
| **Frontend** | `frontend/pages/dashboard/medical-records.html` | Medical records list page shell |
| **Frontend** | `frontend/pages/dashboard/medical-record-detail.html` | Printable consultation & prescription detail page shell |
| **Frontend** | `frontend/pages/dashboard/consultation.html` | Doctor consultation & dynamic prescription creation page shell |
| **Frontend** | `frontend/js/modules/medical-records.js` | Records list, consultation modal/page, dynamic medication rows, print trigger |
| **Frontend** | `frontend/css/input.css`, `frontend/css/output.css` | Shared Tailwind CSS source and compiled stylesheet (includes `@media print` `.print:hidden`) |
| **Backend** | `backend/src/modules/medical-records/medical-records.routes.js` | Consultations, pending consultable list, clinical history, and medical records CRUD |
| **Backend** | `backend/src/utils/transaction.js` | `withTransaction()` wrapper used for atomic consultation creation |
| **Database** | `medical_records` | Symptoms, diagnosis, treatment notes, follow-up date (1-to-1 with `appointments`) |
| **Database** | `prescriptions` | General prescription instructions (1-to-1 with `medical_records`) |
| **Database** | `prescription_items` | Multiple medication rows (`medication_name`, `dosage`, `frequency`, `duration`, `notes`) |
| **Database** | `appointments` | Locked (`FOR UPDATE`) and updated to `status = 'completed'` inside consultation transaction |
| **Database** | `patients`, `doctors`, `users`, `departments` | Joined for patient summary, doctor credentials, and department info |
| **API** | `GET /api/consultations/pending` | Lists pending/confirmed appointments without medical records for the logged-in doctor (`doctor`) |
| **API** | `GET /api/consultations/appointment/:id` | Returns appointment context + `priorHistory` (`doctor`) |
| **API** | `POST /api/consultations` | Transactional insert of `medical_records` + `prescriptions` + `prescription_items` + `appointments` completion (`doctor`) |
| **API** | `GET /api/medical-records` | Paginated, searchable records scoped by `doctor` or `patient` (`admin`, `doctor`, `patient`) |
| **API** | `GET /api/medical-records/:id` | Full consultation + prescription items scoped by `doctor` or `patient` (`admin`, `doctor`, `patient`) |

### Dependencies & Coordination
- **Member 2 & Member 3** link into `consultation.html?id=...` and `medical-record-detail.html?id=...`.
- **Member 1** provides `getDoctorIdByUserId` and `getPatientIdByUserId` in `authenticate.js`.

### Important Functions to Understand
- **Backend:** `getPatientClinicalHistory` and the `POST /api/consultations` `withTransaction` block (`medical-records.routes.js`).
- **Frontend:** `renderConsultationFormHtml`, `wireConsultationForm`, `initMedicalRecordsPage`, `initConsultationPage`, `initMedicalRecordDetailPage` (`js/modules/medical-records.js`).

---

## 5. Member 5 — Billing, Payments & Reports

### File, Table & API Mapping

| Category | File Path / Name | Purpose |
| :--- | :--- | :--- |
| **Frontend** | `frontend/pages/dashboard/billing.html` | Billing & invoices list page shell |
| **Frontend** | `frontend/pages/dashboard/bill-detail.html` | Invoice breakdown, payment history, record payment modal, print receipt shell |
| **Frontend** | `frontend/pages/dashboard/reports.html` | Admin reports & analytics page shell (loads Chart.js CDN) |
| **Frontend** | `frontend/js/modules/billing.js` | Bill listing, Generate Bill modal, Record Payment modal, print receipt |
| **Frontend** | `frontend/js/modules/reports.js` | Summary KPIs, Chart.js bar charts, department breakdown table |
| **Frontend** | `frontend/css/input.css`, `frontend/css/output.css` | Shared Tailwind CSS source and compiled stylesheet |
| **Backend** | `backend/src/modules/billing/billing.routes.js` | Billable appointments, bill generation (`INV-XXXXX`), payment recording (`FOR UPDATE`) |
| **Backend** | `backend/src/modules/reports/reports.routes.js` | Revenue, outstanding balance, status/department counts, and 6-month revenue aggregations |
| **Backend** | `backend/src/utils/transaction.js` | `withTransaction()` used for atomic bill generation and payment recording |
| **Database** | `bills` | `bill_number`, `consultation_fee`, `additional_charges`, `discount`, `total_amount`, `paid_amount`, `status` |
| **Database** | `payments` | Individual payment transactions (`amount`, `payment_method`, `reference_number`, `paid_at`) |
| **Database** | `appointments` | Checked for `confirmed`/`completed` status and locked (`FOR UPDATE OF a`) when billing |
| **Database** | `patients`, `doctors`, `users`, `departments` | Joined for invoice details, doctor consultation fee, and department reports |
| **API** | `GET /api/bills/billable-appointments` | Confirmed/completed appointments without an existing bill (`admin`, `receptionist`) |
| **API** | `GET /api/bills` | Paginated, filtered bills; `patient` scoped to own bills (`admin`, `receptionist`, `patient`) |
| **API** | `GET /api/bills/:id` | Bill breakdown + payment history; `patient` scoped to own bills (`admin`, `receptionist`, `patient`) |
| **API** | `POST /api/bills` | Transactional bill creation (`INV-XXXXX`) with discount validation (`admin`, `receptionist`) |
| **API** | `POST /api/bills/:id/payments` | Transactional payment insert + `bills.paid_amount` & `status` update (`admin`, `receptionist`) |
| **API** | `GET /api/reports` | Operational & financial analytics (`admin`) |

### Dependencies & Coordination
- **Member 3 (Appointments)** & **Member 4 (Consultations)** produce the `confirmed` / `completed` appointments that become billable in `GET /api/bills/billable-appointments`.
- **Member 1** provides `authorizeRoles("admin")` for `/api/reports` and `getPatientIdByUserId` for patient-scoped billing.

### Important Functions to Understand
- **Backend:** `POST /api/bills` and `POST /api/bills/:id/payments` transactions (`billing.routes.js`); `Promise.all` report queries (`reports.routes.js`).
- **Frontend:** `openGenerateBillModal`, `openRecordPaymentModal`, `initBillingPage`, `initBillDetailPage` (`js/modules/billing.js`); `ensureChartJs`, `renderBarChart`, `initReportsPage` (`js/modules/reports.js`).

---

## Complete PostgreSQL Database Table List

From `database/schema.sql` (+ session table from `backend/src/app.js`):

1. `users` — Authentication accounts, hashed passwords, roles (`admin`, `receptionist`, `doctor`, `patient`), `is_active`.
2. `departments` — Hospital clinical departments.
3. `doctors` — Doctor profiles linked 1-to-1 with `users` and many-to-1 with `departments`.
4. `patients` — Patient demographics, `patient_code` (`PAT-XXXXX`), optional 1-to-1 link to `users`.
5. `appointments` — Scheduled slots linking `patients`, `doctors`, and `users` (`booked_by_user_id`), with active-slot unique index `uq_appointments_doctor_slot_active`.
6. `medical_records` — Clinical consultation notes linked 1-to-1 with `appointments`.
7. `prescriptions` — Prescription headers linked 1-to-1 with `medical_records`.
8. `prescription_items` — Individual medications linked many-to-1 with `prescriptions` (`ON DELETE CASCADE`).
9. `bills` — Invoices (`INV-XXXXX`) linked 1-to-1 with `appointments`.
10. `payments` — Payment records linked many-to-1 with `bills`.
11. `user_sessions` — Express session persistence table created/managed by `connect-pg-simple`.

---

## Shared Files (Coordinate Before Modifying!)

Team members should **not** modify these files independently without coordinating with the whole group:

- **Backend Core:**
  - `backend/src/app.js` (Express middleware, session store, route mounting)
  - `backend/src/server.js` (server startup & DB ping)
  - `backend/src/config/database.js`, `backend/src/utils/db.js`, `backend/src/utils/transaction.js`, `backend/src/utils/helpers.js`
  - `backend/src/middleware/authenticate.js`, `backend/src/middleware/authorize.js`, `backend/src/middleware/csrf.js`, `backend/src/middleware/validate.js`, `backend/src/middleware/error-handler.js`
- **Frontend Core:**
  - `frontend/js/core/api.js` (Fetch wrapper, CSRF header, `401` handling)
  - `frontend/js/core/auth.js` (session check, `requireAuth`, `logout`)
  - `frontend/js/core/sidebar.js` & `frontend/js/core/navigation.js` (persistent shell, `ROUTE_LOADERS`, role navigation)
  - `frontend/js/core/modal.js`, `frontend/js/core/ui.js`, `frontend/js/core/notifications.js`, `frontend/js/core/utils.js`
  - `frontend/css/input.css`, `frontend/css/output.css`, `frontend/tailwind.config.js`
- **Database:**
  - `database/schema.sql`, `database/migrations/001_init.sql`, `database/seed.sql`

---

## Notes on Incomplete / Design-Specific Items

1. **`frontend/components/` folder:** Although `MIGRATION_PLAN.md` suggested HTML component files, the actual codebase implements reusable UI (sidebar, header, modals, stat cards, badges, pagination) as JavaScript rendering functions in `frontend/js/core/sidebar.js`, `frontend/js/core/modal.js`, and `frontend/js/core/ui.js`.
2. **Intentionally omitted destructive endpoints:** There are no `DELETE` endpoints for `users`, `doctors`, `patients`, `appointments`, `medical-records`, or `bills` (users are deactivated via `PATCH /api/users/:id/status`; appointments are cancelled via `PATCH /api/appointments/:id/status`; only `departments` has `DELETE /api/departments/:id`).
3. **Chart.js CDN dependency:** `frontend/pages/dashboard/reports.html` and `frontend/js/modules/reports.js` load Chart.js `4.4.7` from `cdn.jsdelivr.net`, so `/dashboard/reports` requires internet access to render charts.

---

## Recommended Working Order & Integration Dependencies

1. **Stage 1 — Foundation & Auth (Member 1):** Verify `backend/src/app.js`, PostgreSQL connection, `/api/auth/*`, `users`, `departments`, and `dashboard`.
2. **Stage 2 — Core Entities (Member 2):** Build/verify `doctors` and `patients` (depends on Member 1's `departments` and `POST /api/users`).
3. **Stage 3 — Scheduling (Member 3):** Build/verify `appointments` (depends on Member 2's `/api/doctors/options` and `/api/patients/options`).
4. **Stage 4 — Clinical & Financial (Member 4 & Member 5 in parallel):**
   - **Member 4** integrates `consultations` and `medical-records` with Member 3's appointments.
   - **Member 5** integrates `bills`, `payments`, and `reports` with Member 3 & 4's `confirmed`/`completed` appointments.
5. **Stage 5 — Full End-to-End Integration Testing:** Test the complete lifecycle (`Department → Doctor → Patient → Appointment → Consultation + Prescription → Bill + Payment → Reports`) and verify all 4 roles' `401`/`403`/`404` boundaries.
