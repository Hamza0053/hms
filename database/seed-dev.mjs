// Development-only script to seed sample users for all 4 roles.
// Usage: node --env-file=.env.local database/seed-dev.mjs
// IMPORTANT: Never run this in production.

import bcrypt from "bcryptjs";
import pg from "pg";

const { Pool } = pg;

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to run dev seed script in production.");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL is not set. Pass --env-file=.env.local");
  process.exit(1);
}

const pool = new Pool({ connectionString });

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const passwordHash = await bcrypt.hash("Password123!", 10);

    // 1. Admin
    await client.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ('admin@hospital.local', $1, 'System Admin', '0300-0000001', 'admin')
       ON CONFLICT (email) DO NOTHING`,
      [passwordHash]
    );

    // 2. Receptionist
    await client.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ('reception@hospital.local', $1, 'Sara Ahmed', '0300-0000002', 'receptionist')
       ON CONFLICT (email) DO NOTHING`,
      [passwordHash]
    );

    // 3. Doctor + Department
    const deptRes = await client.query(
      `SELECT id FROM departments WHERE name = 'General Medicine' LIMIT 1`
    );
    const departmentId = deptRes.rows[0]?.id;

    if (departmentId) {
      const docUserRes = await client.query(
        `INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES ('doctor@hospital.local', $1, 'Dr. Usman Tariq', '0300-0000003', 'doctor')
         ON CONFLICT (email) DO NOTHING
         RETURNING id`,
        [passwordHash]
      );
      if (docUserRes.rows[0]?.id) {
        await client.query(
          `INSERT INTO doctors (user_id, department_id, specialization, qualification, consultation_fee)
           VALUES ($1, $2, 'General Physician', 'MBBS, FCPS', 1500.00)
           ON CONFLICT (user_id) DO NOTHING`,
          [docUserRes.rows[0].id, departmentId]
        );
      }
    }

    // 4. Patient
    const patUserRes = await client.query(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ('patient@hospital.local', $1, 'Bilal Hassan', '0300-0000004', 'patient')
       ON CONFLICT (email) DO NOTHING
       RETURNING id`,
      [passwordHash]
    );
    if (patUserRes.rows[0]?.id) {
      await client.query(
        `INSERT INTO patients (user_id, patient_code, full_name, phone, email, gender, blood_group)
         VALUES ($1, 'PAT-00001', 'Bilal Hassan', '0300-0000004', 'patient@hospital.local', 'male', 'O+')
         ON CONFLICT (patient_code) DO NOTHING`,
        [patUserRes.rows[0].id]
      );
    }

    await client.query("COMMIT");
    console.log("Development users seeded successfully (password: Password123!).");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Failed to seed dev users:", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
