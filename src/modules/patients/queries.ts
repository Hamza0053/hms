import { query, withTransaction } from "@/lib/db";
import type { PatientRow } from "@/types/database";

export async function listPatients(params: {
  search?: string;
  gender?: string;
  doctorId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ patients: PatientRow[]; total: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.doctorId !== undefined && params.doctorId !== null) {
    values.push(params.doctorId);
    conditions.push(
      `EXISTS (SELECT 1 FROM appointments a WHERE a.patient_id = p.id AND a.doctor_id = $${values.length})`
    );
  }

  if (params.search && params.search.trim() !== "") {
    values.push(`%${params.search.trim()}%`);
    const idx = values.length;
    conditions.push(
      `(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR p.phone ILIKE $${idx})`
    );
  }

  if (params.gender && ["male", "female", "other"].includes(params.gender)) {
    values.push(params.gender);
    conditions.push(`p.gender = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*) AS count FROM patients p ${whereClause}`,
    values
  );

  const dataValues = [...values, pageSize, offset];
  const dataRes = await query<PatientRow>(
    `SELECT p.*
     FROM patients p
     ${whereClause}
     ORDER BY p.created_at DESC, p.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    dataValues
  );

  return {
    patients: dataRes.rows,
    total: Number(countRes.rows[0]?.count ?? 0),
  };
}

export async function getPatientById(
  id: number,
  doctorId?: number | null
): Promise<PatientRow | null> {
  if (doctorId !== undefined && doctorId !== null) {
    const res = await query<PatientRow>(
      `SELECT p.*
       FROM patients p
       WHERE p.id = $1
         AND EXISTS (
           SELECT 1 FROM appointments a
           WHERE a.patient_id = p.id AND a.doctor_id = $2
         )
       LIMIT 1`,
      [id, doctorId]
    );
    return res.rows[0] ?? null;
  }

  const res = await query<PatientRow>(
    `SELECT * FROM patients WHERE id = $1 LIMIT 1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function createWalkInPatient(params: {
  fullName: string;
  phone: string;
  email?: string;
  dateOfBirth?: string;
  gender?: string;
  bloodGroup?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
}): Promise<{ id: number; patientCode: string }> {
  return withTransaction(async (client) => {
    const tempCode = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const insertRes = await client.query<{ id: number }>(
      `INSERT INTO patients (
         patient_code, full_name, phone, email, date_of_birth,
         gender, blood_group, address, emergency_contact_name, emergency_contact_phone
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        tempCode,
        params.fullName.trim(),
        params.phone.trim(),
        params.email?.trim() || null,
        params.dateOfBirth || null,
        params.gender || null,
        params.bloodGroup || null,
        params.address?.trim() || null,
        params.emergencyContactName?.trim() || null,
        params.emergencyContactPhone?.trim() || null,
      ]
    );

    const id = insertRes.rows[0].id;
    const patientCode = `PAT-${String(id).padStart(5, "0")}`;
    await client.query(`UPDATE patients SET patient_code = $1 WHERE id = $2`, [
      patientCode,
      id,
    ]);

    return { id, patientCode };
  });
}

export async function updatePatientById(
  id: number,
  params: {
    fullName: string;
    phone: string;
    email?: string;
    dateOfBirth?: string;
    gender?: string;
    bloodGroup?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
  }
): Promise<void> {
  await query(
    `UPDATE patients
     SET full_name = $1,
         phone = $2,
         email = $3,
         date_of_birth = $4,
         gender = $5,
         blood_group = $6,
         address = $7,
         emergency_contact_name = $8,
         emergency_contact_phone = $9
     WHERE id = $10`,
    [
      params.fullName.trim(),
      params.phone.trim(),
      params.email?.trim() || null,
      params.dateOfBirth || null,
      params.gender || null,
      params.bloodGroup || null,
      params.address?.trim() || null,
      params.emergencyContactName?.trim() || null,
      params.emergencyContactPhone?.trim() || null,
      id,
    ]
  );
}
