# Hospital Management System — Test Data Report

## 1. Demo Login Credentials

All demo accounts share the same password: **`12345678`** (hashed with `bcryptjs`, salt rounds = `10`).

### Primary Seeded Demo Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@hospital.hms` | `12345678` |
| **Receptionist** | `reception@hospital.hms` | `12345678` |
| **Doctor** | `doctor@hospital.hms` | `12345678` |
| **Patient** | `patient@hospital.hms` | `12345678` |

### Additional Demo Accounts (`@hospital.hms`)
| Role | Email(s) | Password |
| :--- | :--- | :--- |
| **Admin** | `kamran@hospital.hms` | `12345678` |
| **Receptionist** | `hina@hospital.hms`, `zainab@hospital.hms` | `12345678` |
| **Doctor** | `maryam@hospital.hms`, `nabil@hospital.hms`, `ali@hospital.hms`, `sana@hospital.hms`, `hamza@hospital.hms`, `fatima@hospital.hms`, `omar@hospital.hms`, `ayesha@hospital.hms`, `nadia@hospital.hms`, `fahad@hospital.hms`, `zara@hospital.hms`, `saad@hospital.hms` | `12345678` |
| **Patient** | `patient@hospital.hms`, `hashim@hospital.hms`, `amina@hospital.hms`, `hassan@hospital.hms`, `mariam@hospital.hms`, `talha@hospital.hms`, `zain@hospital.hms`, `hira@hospital.hms`, `salman@hospital.hms`, `kiran@hospital.hms`, `waqas@hospital.hms`, `sadia@hospital.hms`, `danish@hospital.hms`, `maham@hospital.hms`, `asad@hospital.hms`, `noor@hospital.hms`, `faisal@hospital.hms`, `rida@hospital.hms`, `imran@hospital.hms`, `sanac@hospital.hms`, `junaid@hospital.hms`, `iqra@hospital.hms`, `salmans@hospital.hms`, `kiranq@hospital.hms`, `waqasb@hospital.hms`, `sadiac@hospital.hms`, `danishs@hospital.hms`, `mahamm@hospital.hms`, `asada@hospital.hms`, `noork@hospital.hms`, `faisalm@hospital.hms`, `ridar@hospital.hms`, `imrans@hospital.hms`, `sanaq@hospital.hms` | `12345678` |

---

## 2. Number of Records Inserted & Final Database Totals

| Table / Entity | Inserted in This Run | Total in `hospital_db` After Run |
| :--- | ---: | ---: |
| `departments` | 4 | 8 |
| `users` | 46 *(1 admin, 2 receptionists, 10 doctors, 33 patients)* | 52 |
| `doctors` | 10 | 13 |
| `patients` | 32 *(all 34 patients now have linked portal login accounts)* | 34 |
| `appointments` | 56 | 60 |
| `medical_records` | 30 | 31 |
| `prescriptions` | 30 | 31 |
| `prescription_items` | 66 | 67 |
| `bills` | 28 | 29 |
| `payments` | 25 | 25 |

---

## 3. Summary of Generated Test Scenarios

- **Departments & Doctors:** 4 new departments (`Neurology`, `Dermatology`, `ENT`, `Gynecology`) added alongside the existing 4 (`General Medicine`, `Cardiology`, `Pediatrics`, `Orthopedics`). 10 new doctors distributed across all 8 departments with varied consultation fees (`1500.00`–`2800.00` PKR) and `Mon-Sat` (`09:00:00`–`17:00:00`) schedules.
- **Patients:** 20 portal-registered patients (with `users` accounts) and 12 walk-in patients (`user_id IS NULL`), all assigned sequential `PAT-XXXXX` codes, varied blood groups, genders, and emergency contacts.
- **Appointments (56 inserted):**
  - `30` `completed` appointments across past dates (`2026-08-12` to `2026-12-14`)
  - `12` `confirmed` appointments on current/upcoming dates (`2026-12-17` to `2026-12-28`)
  - `8` `pending` appointments on upcoming dates
  - `6` `cancelled` appointments
  - All active slots respect `uq_appointments_doctor_slot_active`.
- **Medical Records & Prescriptions:** 30 medical records linked 1-to-1 to the 30 newly created `completed` appointments, each with varied symptoms, diagnoses, treatment notes, 14-day follow-up dates, a `prescriptions` record, and 2–3 `prescription_items` (`66` items total).
- **Billing & Payments:** 28 bills (`INV-XXXXX`) generated for 22 `completed` and 6 `confirmed` appointments with varied `additional_charges` (`0`, `250`, `500`) and `discount` (`0`, `200`):
  - `12` `paid` bills (half paid in 2 split installments across `cash`/`card`/`bank_transfer`, half paid in full)
  - `8` `partially_paid` bills (50% advance payment recorded)
  - `8` `unpaid` bills (`paid_amount = 0`)

---

## 4. Insertion Errors or Skipped Records

- **Errors:** `0` (entire insertion executed atomically inside `withTransaction`).
- **Skipped records:** `0` (`SKIPPED: 0 []`). No existing tables were dropped, truncated, or overwritten.

---

## 5. Verification Results

All verification checks passed against the Express backend and PostgreSQL database:

- **Billing Math Consistency:** `BILL MATH MISMATCHES: 0` (`bills.paid_amount` equals `SUM(payments.amount)` for every bill).
- **All 4 Roles Login & Dashboard Stats Verified:**
  - `admin.demo@demo.hms.local` → `{ totalPatients: 34, totalDoctors: 13, todaysAppointments: 5, unpaidBillsCount: 17 }`
  - `reception1@demo.hms.local` → `{ totalPatients: 34, todaysAppointments: 5, pendingAppointments: 10, unpaidBillsCount: 17 }`
  - `dr.ali@demo.hms.local` → `{ todaysAppointments: 0, upcomingAppointments: 1, completedConsultations: 3 }`
  - `pat.demo1@demo.hms.local` → `{ upcomingAppointments: 1, totalMedicalRecords: 1, unpaidBalance: '1200.00' }`
- **Reports Summary (`/api/reports`):** `{ totalRevenueCollected: 32250, totalOutstanding: 28190, totalAppointments: 60, totalPatients: 34 }`.
- **RBAC Enforcement:** `reception1 → /api/reports` (`403`), `dr.ali → /api/bills` (`403`), `pat.demo1 → /api/users` (`403`).

---

## 6. Instructions for Identifying Test Records

- **Users:** All newly added demo users have emails ending in `@demo.hms.local` (and names containing `(Demo)` for admin, receptionists, and patients).
- **Patients:** All newly added demo patients have `(Demo)` in `full_name` and synthetic phone prefixes (`0311-400xxxx` for portal patients, `0333-600xxxx` for walk-in patients).
- **Payments:** All generated payment rows have `reference_number` values formatted as `REF-<bill_id>-A`, `REF-<bill_id>-B`, `REF-<bill_id>-FULL`, or `REF-<bill_id>-PART`.
