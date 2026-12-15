import { query } from "@/lib/db";
import type { AppointmentStatus } from "@/types/database";

export interface AppointmentListItem {
  id: number;
  patient_id: number;
  patient_code: string;
  patient_name: string;
  doctor_id: number;
  doctor_name: string;
  department_name: string;
  consultation_fee: string;
  appointment_date: Date;
  appointment_time: string;
  status: AppointmentStatus;
  reason: string | null;
  medical_record_id: number | null;
  created_at: Date;
}

export interface DoctorOption {
  id: number;
  full_name: string;
  department_name: string;
  specialization: string;
  consultation_fee: string;
  available_days: string;
  start_time: string;
  end_time: string;
}

export interface PatientOption {
  id: number;
  patient_code: string;
  full_name: string;
}

export async function listAppointments(params: {
  search?: string;
  status?: string;
  date?: string;
  doctorId?: number | null;
  patientId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ appointments: AppointmentListItem[]; total: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.doctorId !== undefined && params.doctorId !== null) {
    values.push(params.doctorId);
    conditions.push(`a.doctor_id = $${values.length}`);
  }

  if (params.patientId !== undefined && params.patientId !== null) {
    values.push(params.patientId);
    conditions.push(`a.patient_id = $${values.length}`);
  }

  if (
    params.status &&
    ["pending", "confirmed", "completed", "cancelled"].includes(params.status)
  ) {
    values.push(params.status);
    conditions.push(`a.status = $${values.length}`);
  }

  if (params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)) {
    values.push(params.date);
    conditions.push(`a.appointment_date = $${values.length}`);
  }

  if (params.search && params.search.trim() !== "") {
    values.push(`%${params.search.trim()}%`);
    const idx = values.length;
    conditions.push(
      `(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR du.full_name ILIKE $${idx})`
    );
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*) AS count
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users du ON du.id = d.user_id
     ${whereClause}`,
    values
  );

  const dataValues = [...values, pageSize, offset];
  const dataRes = await query<AppointmentListItem>(
    `SELECT
       a.id,
       a.patient_id,
       p.patient_code,
       p.full_name AS patient_name,
       a.doctor_id,
       du.full_name AS doctor_name,
       dep.name AS department_name,
       d.consultation_fee,
       a.appointment_date,
       a.appointment_time,
       a.status,
       a.reason,
       mr.id AS medical_record_id,
       a.created_at
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN medical_records mr ON mr.appointment_id = a.id
     ${whereClause}
     ORDER BY a.appointment_date DESC, a.appointment_time DESC, a.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    dataValues
  );

  return {
    appointments: dataRes.rows,
    total: Number(countRes.rows[0]?.count ?? 0),
  };
}

export async function listActiveDoctorOptions(): Promise<DoctorOption[]> {
  const res = await query<DoctorOption>(
    `SELECT
       d.id, u.full_name, dep.name AS department_name,
       d.specialization, d.consultation_fee,
       d.available_days, d.start_time, d.end_time
     FROM doctors d
     JOIN users u ON u.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     WHERE u.is_active = TRUE
     ORDER BY u.full_name ASC`
  );
  return res.rows;
}

export async function listPatientOptions(): Promise<PatientOption[]> {
  const res = await query<PatientOption>(
    `SELECT id, patient_code, full_name
     FROM patients
     ORDER BY full_name ASC
     LIMIT 200`
  );
  return res.rows;
}

export async function getAppointmentById(id: number): Promise<{
  id: number;
  patient_id: number;
  doctor_id: number;
  status: AppointmentStatus;
} | null> {
  const res = await query<{
    id: number;
    patient_id: number;
    doctor_id: number;
    status: AppointmentStatus;
  }>(
    `SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = $1 LIMIT 1`,
    [id]
  );
  return res.rows[0] ?? null;
}

export async function createAppointment(params: {
  patientId: number;
  doctorId: number;
  bookedByUserId: number;
  appointmentDate: string;
  appointmentTime: string;
  reason?: string;
}): Promise<{ id: number }> {
  const res = await query<{ id: number }>(
    `INSERT INTO appointments (
       patient_id, doctor_id, booked_by_user_id, appointment_date, appointment_time, reason
     )
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      params.patientId,
      params.doctorId,
      params.bookedByUserId,
      params.appointmentDate,
      params.appointmentTime,
      params.reason?.trim() || null,
    ]
  );
  return { id: res.rows[0].id };
}

export async function updateAppointmentStatus(
  id: number,
  status: AppointmentStatus
): Promise<void> {
  await query(`UPDATE appointments SET status = $1 WHERE id = $2`, [
    status,
    id,
  ]);
}

export async function rescheduleAppointment(
  id: number,
  appointmentDate: string,
  appointmentTime: string
): Promise<void> {
  await query(
    `UPDATE appointments
     SET appointment_date = $1, appointment_time = $2
     WHERE id = $3`,
    [appointmentDate, appointmentTime, id]
  );
}
