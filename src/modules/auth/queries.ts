import { query, withTransaction } from "@/lib/db";
import type { DepartmentRow, UserRole } from "@/types/database";

export interface PublicUserListItem {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: Date;
}

export async function findUserByEmail(
  email: string
): Promise<{ id: number; email: string } | null> {
  const result = await query<{ id: number; email: string }>(
    `SELECT id, email FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [email.trim().toLowerCase()]
  );
  return result.rows[0] ?? null;
}

export async function listUsers(): Promise<PublicUserListItem[]> {
  const result = await query<PublicUserListItem>(
    `SELECT id, email, full_name, phone, role, is_active, created_at
     FROM users
     ORDER BY created_at DESC, id DESC`
  );
  return result.rows;
}

export async function listDepartments(): Promise<
  Pick<DepartmentRow, "id" | "name">[]
> {
  const result = await query<Pick<DepartmentRow, "id" | "name">>(
    `SELECT id, name FROM departments ORDER BY name ASC`
  );
  return result.rows;
}

export async function createPatientAccount(params: {
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  dateOfBirth?: string;
  gender?: "male" | "female" | "other";
}): Promise<{ userId: number; patientId: number; patientCode: string }> {
  return withTransaction(async (client) => {
    const userRes = await client.query<{ id: number }>(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ($1, $2, $3, $4, 'patient')
       RETURNING id`,
      [
        params.email.trim().toLowerCase(),
        params.passwordHash,
        params.fullName.trim(),
        params.phone.trim(),
      ]
    );
    const userId = userRes.rows[0].id;

    const tempCode = `TMP-${userId}-${Date.now()}`;
    const patientRes = await client.query<{ id: number }>(
      `INSERT INTO patients (user_id, patient_code, full_name, phone, email, date_of_birth, gender)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        userId,
        tempCode,
        params.fullName.trim(),
        params.phone.trim(),
        params.email.trim().toLowerCase(),
        params.dateOfBirth || null,
        params.gender || null,
      ]
    );
    const patientId = patientRes.rows[0].id;
    const patientCode = `PAT-${String(patientId).padStart(5, "0")}`;

    await client.query(`UPDATE patients SET patient_code = $1 WHERE id = $2`, [
      patientCode,
      patientId,
    ]);

    return { userId, patientId, patientCode };
  });
}

export async function createStaffAccount(params: {
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role: "admin" | "receptionist" | "doctor";
  departmentId?: number;
  specialization?: string;
  qualification?: string;
  consultationFee?: number;
}): Promise<{ userId: number }> {
  return withTransaction(async (client) => {
    const userRes = await client.query<{ id: number }>(
      `INSERT INTO users (email, password_hash, full_name, phone, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        params.email.trim().toLowerCase(),
        params.passwordHash,
        params.fullName.trim(),
        params.phone?.trim() || null,
        params.role,
      ]
    );
    const userId = userRes.rows[0].id;

    if (params.role === "doctor") {
      await client.query(
        `INSERT INTO doctors (user_id, department_id, specialization, qualification, consultation_fee)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          userId,
          params.departmentId,
          params.specialization?.trim(),
          params.qualification?.trim(),
          params.consultationFee ?? 0,
        ]
      );
    }

    return { userId };
  });
}

export async function setUserActiveStatus(
  userId: number,
  isActive: boolean
): Promise<void> {
  await query(`UPDATE users SET is_active = $1 WHERE id = $2`, [
    isActive,
    userId,
  ]);
}
