const express = require("express");
const { z } = require("zod");
const {
  authenticateUser,
  getDoctorIdByUserId,
  getPatientIdByUserId,
} = require("../../middleware/authenticate");
const { authorizeRoles } = require("../../middleware/authorize");
const { validateBody } = require("../../middleware/validate");
const { query } = require("../../utils/db");
const { withTransaction } = require("../../utils/transaction");
const {
  AppError,
  asyncHandler,
  isPgUniqueViolation,
  parsePagination,
} = require("../../utils/helpers");

const prescriptionItemSchema = z.object({
  medicationName: z.string().trim().min(1, "Medication name is required.").max(150),
  dosage: z.string().trim().min(1, "Dosage is required.").max(100),
  frequency: z.string().trim().min(1, "Frequency is required.").max(100),
  duration: z.string().trim().min(1, "Duration is required.").max(100),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

const createConsultationSchema = z.object({
  appointmentId: z.coerce.number().int().positive("Select an appointment."),
  symptoms: z.string().trim().min(2, "Symptoms are required.").max(2000),
  diagnosis: z.string().trim().min(2, "Diagnosis is required.").max(2000),
  treatmentNotes: z.string().trim().max(2000).optional().or(z.literal("")),
  followUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  prescriptionInstructions: z.string().trim().max(1000).optional().or(z.literal("")),
  items: z.array(prescriptionItemSchema).default([]),
});

async function getPatientClinicalHistory(patientId) {
  const recordsRes = await query(
    `SELECT
       mr.id, mr.appointment_id, a.appointment_date,
       du.full_name AS doctor_name, dep.name AS department_name,
       mr.symptoms, mr.diagnosis, mr.treatment_notes, mr.follow_up_date,
       pr.id AS prescription_id, pr.instructions AS prescription_instructions
     FROM medical_records mr
     JOIN appointments a ON a.id = mr.appointment_id
     JOIN doctors d ON d.id = mr.doctor_id
     JOIN users du ON du.id = d.user_id
     JOIN departments dep ON dep.id = d.department_id
     LEFT JOIN prescriptions pr ON pr.medical_record_id = mr.id
     WHERE mr.patient_id = $1
     ORDER BY a.appointment_date DESC, mr.id DESC`,
    [patientId]
  );

  const records = recordsRes.rows;
  const prescriptionIds = records.map((r) => r.prescription_id).filter(Boolean);
  const itemsByPrescription = new Map();

  if (prescriptionIds.length > 0) {
    const itemsRes = await query(
      `SELECT id, prescription_id, medication_name, dosage, frequency, duration, notes
       FROM prescription_items
       WHERE prescription_id = ANY($1::int[])
       ORDER BY id ASC`,
      [prescriptionIds]
    );
    for (const item of itemsRes.rows) {
      const list = itemsByPrescription.get(item.prescription_id) || [];
      list.push(item);
      itemsByPrescription.set(item.prescription_id, list);
    }
  }

  return records.map((r) => ({
    ...r,
    items: r.prescription_id ? itemsByPrescription.get(r.prescription_id) || [] : [],
  }));
}

const router = express.Router();
router.use(authenticateUser);

// Pending consultable appointments for the logged-in doctor
router.get(
  "/consultations/pending",
  authorizeRoles("doctor"),
  asyncHandler(async (req, res) => {
    const doctorId = await getDoctorIdByUserId(req.user.id);
    if (!doctorId) return res.json({ appointments: [] });

    const result = await query(
      `SELECT
         a.id AS appointment_id, a.appointment_date, a.appointment_time,
         p.full_name AS patient_name, p.patient_code, a.reason
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       WHERE a.doctor_id = $1
         AND a.status IN ('pending', 'confirmed')
         AND NOT EXISTS (SELECT 1 FROM medical_records mr WHERE mr.appointment_id = a.id)
       ORDER BY a.appointment_date ASC, a.appointment_time ASC`,
      [doctorId]
    );
    res.json({ appointments: result.rows });
  })
);

// Appointment context + prior clinical history for a doctor's consultation page
router.get(
  "/consultations/appointment/:id",
  authorizeRoles("doctor"),
  asyncHandler(async (req, res) => {
    const doctorId = await getDoctorIdByUserId(req.user.id);
    if (!doctorId) throw new AppError("Doctor profile not found.", 404);

    const appointmentId = Number(req.params.id);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
      throw new AppError("Invalid appointment ID.", 400);
    }

    const aptRes = await query(
      `SELECT
         a.id, a.appointment_date, a.appointment_time, a.status, a.reason,
         a.patient_id, p.patient_code, p.full_name AS patient_name,
         p.gender AS patient_gender, p.date_of_birth AS patient_dob,
         p.blood_group AS patient_blood_group, mr.id AS medical_record_id
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       LEFT JOIN medical_records mr ON mr.appointment_id = a.id
       WHERE a.id = $1 AND a.doctor_id = $2
       LIMIT 1`,
      [appointmentId, doctorId]
    );

    const appointment = aptRes.rows[0];
    if (!appointment || appointment.status === "cancelled") {
      throw new AppError("Appointment not found or cancelled.", 404);
    }

    const priorHistory = await getPatientClinicalHistory(appointment.patient_id);
    res.json({ appointment, priorHistory });
  })
);

// Create consultation + prescription + items + mark appointment completed (single transaction)
router.post(
  "/consultations",
  authorizeRoles("doctor"),
  validateBody(createConsultationSchema),
  asyncHandler(async (req, res) => {
    const doctorId = await getDoctorIdByUserId(req.user.id);
    if (!doctorId) throw new AppError("Doctor profile not found.", 404);

    const data = req.validatedBody;

    try {
      const created = await withTransaction(async (client) => {
        const aptRes = await client.query(
          `SELECT id, patient_id, doctor_id, status
           FROM appointments
           WHERE id = $1
           FOR UPDATE`,
          [data.appointmentId]
        );
        const apt = aptRes.rows[0];
        if (!apt) throw new AppError("Appointment not found.", 404);
        if (apt.doctor_id !== doctorId) {
          throw new AppError("You can only record consultations for your own appointments.", 403);
        }
        if (apt.status === "cancelled") {
          throw new AppError("Cannot record consultation for a cancelled appointment.", 400);
        }

        const mrRes = await client.query(
          `INSERT INTO medical_records (
             appointment_id, patient_id, doctor_id, symptoms, diagnosis, treatment_notes, follow_up_date
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING id`,
          [
            apt.id,
            apt.patient_id,
            doctorId,
            data.symptoms,
            data.diagnosis,
            data.treatmentNotes || null,
            data.followUpDate || null,
          ]
        );
        const medicalRecordId = mrRes.rows[0].id;

        if (data.items.length > 0 || data.prescriptionInstructions) {
          const prRes = await client.query(
            `INSERT INTO prescriptions (medical_record_id, patient_id, doctor_id, instructions)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [
              medicalRecordId,
              apt.patient_id,
              doctorId,
              data.prescriptionInstructions || null,
            ]
          );
          const prescriptionId = prRes.rows[0].id;

          for (const item of data.items) {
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

        await client.query(`UPDATE appointments SET status = 'completed' WHERE id = $1`, [apt.id]);
        return { medicalRecordId };
      });

      res.status(201).json({
        ...created,
        message: "Consultation, prescription, and appointment completion saved.",
      });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new AppError("A medical record already exists for this appointment.", 409);
      }
      throw err;
    }
  })
);

// List medical records (scoped by role)
router.get(
  "/medical-records",
  authorizeRoles("admin", "doctor", "patient"),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = parsePagination(req.query, 10);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";

    const doctorId = req.user.role === "doctor" ? await getDoctorIdByUserId(req.user.id) : null;
    const patientId = req.user.role === "patient" ? await getPatientIdByUserId(req.user.id) : null;

    if ((req.user.role === "doctor" && !doctorId) || (req.user.role === "patient" && !patientId)) {
      return res.json({ records: [], total: 0, page, pageSize, totalPages: 1 });
    }

    const conditions = [];
    const values = [];

    if (doctorId !== null) {
      values.push(doctorId);
      conditions.push(`mr.doctor_id = $${values.length}`);
    }
    if (patientId !== null) {
      values.push(patientId);
      conditions.push(`mr.patient_id = $${values.length}`);
    }
    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(
        `(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR mr.diagnosis ILIKE $${idx} OR du.full_name ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*) AS count
       FROM medical_records mr
       JOIN patients p ON p.id = mr.patient_id
       JOIN doctors d ON d.id = mr.doctor_id
       JOIN users du ON du.id = d.user_id
       ${whereClause}`,
      values
    );

    const dataRes = await query(
      `SELECT
         mr.id, mr.appointment_id, a.appointment_date,
         mr.patient_id, p.patient_code, p.full_name AS patient_name,
         p.gender AS patient_gender, p.date_of_birth AS patient_dob,
         mr.doctor_id, du.full_name AS doctor_name,
         d.specialization AS doctor_specialization, d.qualification AS doctor_qualification,
         dep.name AS department_name, mr.diagnosis, mr.follow_up_date,
         (pr.id IS NOT NULL) AS has_prescription, mr.created_at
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
      [...values, pageSize, offset]
    );

    const total = Number(countRes.rows[0]?.count ?? 0);
    res.json({
      records: dataRes.rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  })
);

// Medical record detail + prescription items (scoped by role)
router.get(
  "/medical-records/:id",
  authorizeRoles("admin", "doctor", "patient"),
  asyncHandler(async (req, res) => {
    const recordId = Number(req.params.id);
    if (!Number.isInteger(recordId) || recordId <= 0) throw new AppError("Invalid medical record ID.", 400);

    const doctorId = req.user.role === "doctor" ? await getDoctorIdByUserId(req.user.id) : null;
    const patientId = req.user.role === "patient" ? await getPatientIdByUserId(req.user.id) : null;

    if ((req.user.role === "doctor" && !doctorId) || (req.user.role === "patient" && !patientId)) {
      throw new AppError("Medical record not found.", 404);
    }

    const conditions = ["mr.id = $1"];
    const values = [recordId];
    if (doctorId !== null) {
      values.push(doctorId);
      conditions.push(`mr.doctor_id = $${values.length}`);
    }
    if (patientId !== null) {
      values.push(patientId);
      conditions.push(`mr.patient_id = $${values.length}`);
    }

    const resRecord = await query(
      `SELECT
         mr.id, mr.appointment_id, a.appointment_date, a.appointment_time,
         mr.patient_id, p.patient_code, p.full_name AS patient_name,
         p.gender AS patient_gender, p.date_of_birth AS patient_dob,
         mr.doctor_id, du.full_name AS doctor_name,
         d.specialization AS doctor_specialization, d.qualification AS doctor_qualification,
         dep.name AS department_name, mr.symptoms, mr.diagnosis,
         mr.treatment_notes, mr.follow_up_date, mr.created_at,
         pr.id AS prescription_id, pr.instructions AS prescription_instructions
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

    const record = resRecord.rows[0];
    if (!record) throw new AppError("Medical record not found.", 404);

    let items = [];
    if (record.prescription_id) {
      const itemsRes = await query(
        `SELECT id, prescription_id, medication_name, dosage, frequency, duration, notes
         FROM prescription_items
         WHERE prescription_id = $1
         ORDER BY id ASC`,
        [record.prescription_id]
      );
      items = itemsRes.rows;
    }

    res.json({ record: { ...record, items } });
  })
);

module.exports = router;
