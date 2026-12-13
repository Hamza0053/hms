import { query, withTransaction } from "@/lib/db";
import type { PrescriptionItemRow } from "@/types/database";

export interface MedicalRecordListItem {
  id: number;
  appointment_id: number;
  appointment_date: Date;
  patient_id: number;
  patient_code: string;
  patient_name: string;
  doctor_id: number;
  doctor_name: string;
  department_name: string;
  diagnosis: string;
  follow_up_date: Date | null;
  has_prescription: boolean;
  created_at: Date;
}

export interface MedicalRecordDetail {
  id: number;
  appointment_id: number;
  appointment_date: Date;
  appointment_time: string;
  patient_id: number;
  patient_code: string;
  patient_name: string;
  doctor_id: number;
  doctor_name: string;
  department_name: string;
  symptoms: string;
  diagnosis: string;
  treatment_notes: string | null;
  follow_up_date: Date | null;
  created_at: Date;
  prescription_id: number | null;
  prescription_instructions: string | null;
  items: PrescriptionItemRow[];
}

export interface PendingConsultationOption {
  appointment_id: number;
  appointment_date: Date;
  appointment_time: string;
  patient_name: string;
  patient_code: string;
  reason: string | null;
}

export async function listMedicalRecords(params: {
  search?: string;
  doctorId?: number | null;
  patientId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ records: MedicalRecordListItem[]; total: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.doctorId !== undefined && params.doctorId !== null) {
    values.push(params.doctorId);
    conditions.push(`mr.doctor_id = $${values.length}`);
  }

  if (params.patientId !== undefined && params.patientId !== null) {
    values.push(params.patientId);
    conditions.push(`mr.patient_id = $${values.length}`);
  }

  if (params.search && params.search.trim() !== "") {
    values.push(`%${params.search.trim()}%`);
    const idx = values.length;
    conditions.push(
      `(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR mr.diagnosis ILIKE $${idx} OR du.full_name ILIKE $${idx})`
    );
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*) AS count
     FROM medical_records mr
     JOIN patients p ON p.id = mr.patient_id
     JOIN doctors d ON d.id = mr.doctor_id
     JOIN users du ON du.id = d.user_id
     ${whereClause}`,
    values
  );

  const dataValues = [...values, pageSize, offset];
  const dataRes = await query<
    Omit<MedicalRecordListItem, "has_prescription"> & {
      has_prescription: boolean;
    }
  >(
    `SELECT
       mr.id,
       mr.appointment_id,
       a.appointment_date,
       mr.patient_id,
       p.patient_code,
       p.full_name AS patient_name,
       mr.doctor_id,
       du.full_name AS doctor_name,
       dep.name AS department_name,
       mr.diagnosis,
       mr.follow_up_date,
       (pr.id IS NOT NULL) AS has_prescription,
       mr.created_at
     FROM medical_records mr
     JOIN appointments a ON a.id = mr.appointment_id
     JOIN patients p ON p.id = mr.patient_id
     JOIN doctors d ON d.id = mr.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN prescriptions pr ON pr.medical_record_id = mr.id
     ${whereClause}
     ORDER BY mr.created_at DESC, mr.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    dataValues
  );

  return {
    records: dataRes.rows,
    total: Number(countRes.rows[0]?.count ?? 0),
  };
}

export async function getMedicalRecordDetail(params: {
  recordId: number;
  doctorId?: number | null;
  patientId?: number | null;
}): Promise<MedicalRecordDetail | null> {
  const conditions: string[] = ["mr.id = $1"];
  const values: unknown[] = [params.recordId];

  if (params.doctorId !== undefined && params.doctorId !== null) {
    values.push(params.doctorId);
    conditions.push(`mr.doctor_id = $${values.length}`);
  }
  if (params.patientId !== undefined && params.patientId !== null) {
    values.push(params.patientId);
    conditions.push(`mr.patient_id = $${values.length}`);
  }

  const res = await query<Omit<MedicalRecordDetail, "items">>(
    `SELECT
       mr.id,
       mr.appointment_id,
       a.appointment_date,
       a.appointment_time,
       mr.patient_id,
       p.patient_code,
       p.full_name AS patient_name,
       mr.doctor_id,
       du.full_name AS doctor_name,
       dep.name AS department_name,
       mr.symptoms,
       mr.diagnosis,
       mr.treatment_notes,
       mr.follow_up_date,
       mr.created_at,
       pr.id AS prescription_id,
       pr.instructions AS prescription_instructions
     FROM medical_records mr
     JOIN appointments a ON a.id = mr.appointment_id
     JOIN patients p ON p.id = mr.patient_id
     JOIN doctors d ON d.id = mr.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN prescriptions pr ON pr.medical_record_id = mr.id
     WHERE ${conditions.join(" AND ")}
     LIMIT 1`,
    values
  );

  const row = res.rows[0];
  if (!row) return null;

  let items: PrescriptionItemRow[] = [];
  if (row.prescription_id) {
    const itemsRes = await query<PrescriptionItemRow>(
      `SELECT id, prescription_id, medication_name, dosage, frequency, duration, notes
       FROM prescription_items
       WHERE prescription_id = $1
       ORDER BY id ASC`,
      [row.prescription_id]
    );
    items = itemsRes.rows;
  }

  return { ...row, items };
}

export async function listConsultableAppointmentsForDoctor(
  doctorId: number
): Promise<PendingConsultationOption[]> {
  const res = await query<PendingConsultationOption>(
    `SELECT
       a.id AS appointment_id,
       a.appointment_date,
       a.appointment_time,
       p.full_name AS patient_name,
       p.patient_code,
       a.reason
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     WHERE a.doctor_id = $1
       AND a.status IN ('pending', 'confirmed')
       AND NOT EXISTS (
         SELECT 1 FROM medical_records mr WHERE mr.appointment_id = a.id
       )
     ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
    [doctorId]
  );
  return res.rows;
}

export async function createConsultationWithPrescription(params: {
  appointmentId: number;
  doctorId: number;
  symptoms: string;
  diagnosis: string;
  treatmentNotes?: string;
  followUpDate?: string;
  prescriptionInstructions?: string;
  items: {
    medicationName: string;
    dosage: string;
    frequency: string;
    duration: string;
    notes?: string;
  }[];
}): Promise<{ medicalRecordId: number }> {
  return withTransaction(async (client) => {
    const aptRes = await client.query<{
      id: number;
      patient_id: number;
      doctor_id: number;
      status: string;
    }>(
      `SELECT id, patient_id, doctor_id, status
       FROM appointments
       WHERE id = $1
       FOR UPDATE`,
      [params.appointmentId]
    );

    const apt = aptRes.rows[0];
    if (!apt) {
      throw new Error("Appointment not found.");
    }
    if (apt.doctor_id !== params.doctorId) {
      throw new Error("You can only record consultations for your own appointments.");
    }
    if (apt.status === "cancelled") {
      throw new Error("Cannot record consultation for a cancelled appointment.");
    }

    const mrRes = await client.query<{ id: number }>(
      `INSERT INTO medical_records (
         appointment_id, patient_id, doctor_id, symptoms, diagnosis, treatment_notes, follow_up_date
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        apt.id,
        apt.patient_id,
        params.doctorId,
        params.symptoms,
        params.diagnosis,
        params.treatmentNotes || null,
        params.followUpDate || null,
      ]
    );
    const medicalRecordId = mrRes.rows[0].id;

    if (params.items.length > 0 || params.prescriptionInstructions) {
      const prRes = await client.query<{ id: number }>(
        `INSERT INTO prescriptions (medical_record_id, patient_id, doctor_id, instructions)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [
          medicalRecordId,
          apt.patient_id,
          params.doctorId,
          params.prescriptionInstructions || null,
        ]
      );
      const prescriptionId = prRes.rows[0].id;

      for (const item of params.items) {
        await client.query(
          `INSERT INTO prescription_items (
             prescription_id, medication_name, dosage, frequency, duration, notes
           )
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            prescriptionId,
            item.medicationName,
            item.dosage,
            item.frequency,
            item.duration,
            item.notes || null,
          ]
        );
      }
    }

    await client.query(
      `UPDATE appointments SET status = 'completed' WHERE id = $1`,
      [apt.id]
    );

    return { medicalRecordId };
  });
}
