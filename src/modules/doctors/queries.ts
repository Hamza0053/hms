import { query } from "@/lib/db";

export interface DoctorListItem {
  id: number;
  user_id: number;
  full_name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  department_id: number;
  department_name: string;
  specialization: string;
  qualification: string;
  consultation_fee: string;
  available_days: string;
  start_time: string;
  end_time: string;
}

export async function listDoctors(params: {
  search?: string;
  departmentId?: number;
  page?: number;
  pageSize?: number;
}): Promise<{ doctors: DoctorListItem[]; total: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.search && params.search.trim() !== "") {
    values.push(`%${params.search.trim()}%`);
    const idx = values.length;
    conditions.push(
      `(u.full_name ILIKE $${idx} OR d.specialization ILIKE $${idx} OR dep.name ILIKE $${idx})`
    );
  }

  if (params.departmentId) {
    values.push(params.departmentId);
    conditions.push(`d.department_id = $${values.length}`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*) AS count
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     ${whereClause}`,
    values
  );

  const dataValues = [...values, pageSize, offset];
  const limitIdx = values.length + 1;
  const offsetIdx = values.length + 2;

  const dataRes = await query<DoctorListItem>(
    `SELECT
       d.id, d.user_id, u.full_name, u.email, u.phone, u.is_active,
       d.department_id, dep.name AS department_name,
       d.specialization, d.qualification, d.consultation_fee,
       d.available_days, d.start_time, d.end_time
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     ${whereClause}
     ORDER BY u.full_name ASC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataValues
  );

  return {
    doctors: dataRes.rows,
    total: Number(countRes.rows[0]?.count ?? 0),
  };
}

export async function getDoctorById(
  id: number
): Promise<DoctorListItem | null> {
  const res = await query<DoctorListItem>(
    `SELECT
       d.id, d.user_id, u.full_name, u.email, u.phone, u.is_active,
       d.department_id, dep.name AS department_name,
       d.specialization, d.qualification, d.consultation_fee,
       d.available_days, d.start_time, d.end_time
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     WHERE d.id = $1
     LIMIT 1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function updateDoctorProfile(
  id: number,
  params: {
    departmentId: number;
    specialization: string;
    qualification: string;
    consultationFee: number;
    availableDays: string;
    startTime: string;
    endTime: string;
  }
): Promise<void> {
  await query(
    `UPDATE doctors
     SET department_id = $1,
         specialization = $2,
         qualification = $3,
         consultation_fee = $4,
         available_days = $5,
         start_time = $6,
         end_time = $7
     WHERE id = $8`,
    [
      params.departmentId,
      params.specialization,
      params.qualification,
      params.consultationFee,
      params.availableDays,
      params.startTime,
      params.endTime,
      id,
    ]
  );
}
