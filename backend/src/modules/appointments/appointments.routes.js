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
const {
  AppError,
  asyncHandler,
  isPgUniqueViolation,
  parsePagination,
} = require("../../utils/helpers");

const createAppointmentSchema = z.object({
  patientId: z.coerce.number().int().positive().optional(),
  doctorId: z.coerce.number().int().positive("Please select a doctor."),
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date."),
  appointmentTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Please select a valid time."),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

const statusSchema = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
});

const rescheduleSchema = z.object({
  appointmentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date."),
  appointmentTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Please select a valid time."),
});

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/",
  authorizeRoles("admin", "receptionist", "doctor", "patient"),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = parsePagination(req.query, 10);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const date = typeof req.query.date === "string" ? req.query.date.trim() : "";

    const doctorId = req.user.role === "doctor" ? await getDoctorIdByUserId(req.user.id) : null;
    const patientId = req.user.role === "patient" ? await getPatientIdByUserId(req.user.id) : null;

    if ((req.user.role === "doctor" && !doctorId) || (req.user.role === "patient" && !patientId)) {
      return res.json({ appointments: [], total: 0, page, pageSize, totalPages: 1 });
    }

    const conditions = [];
    const values = [];

    if (doctorId !== null) {
      values.push(doctorId);
      conditions.push(`a.doctor_id = $${values.length}`);
    }
    if (patientId !== null) {
      values.push(patientId);
      conditions.push(`a.patient_id = $${values.length}`);
    }
    if (status && ["pending", "confirmed", "completed", "cancelled"].includes(status)) {
      values.push(status);
      conditions.push(`a.status = $${values.length}`);
    }
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      values.push(date);
      conditions.push(`a.appointment_date = $${values.length}`);
    }
    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(`(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR du.full_name ILIKE $${idx})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*) AS count
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       ${whereClause}`,
      values
    );

    const dataRes = await query(
      `SELECT
         a.id, a.patient_id, p.patient_code, p.full_name AS patient_name,
         a.doctor_id, du.full_name AS doctor_name, dep.name AS department_name,
         d.consultation_fee, a.appointment_date, a.appointment_time,
         a.status, a.reason, mr.id AS medical_record_id, a.created_at
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       JOIN departments dep ON dep.id = d.department_id
       LEFT JOIN medical_records mr ON mr.appointment_id = a.id
       ${whereClause}
       ORDER BY a.appointment_date DESC, a.appointment_time DESC, a.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset]
    );

    const total = Number(countRes.rows[0]?.count ?? 0);
    res.json({
      appointments: dataRes.rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  })
);

router.post(
  "/",
  authorizeRoles("admin", "receptionist", "patient"),
  validateBody(createAppointmentSchema),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    let resolvedPatientId = null;

    if (req.user.role === "patient") {
      resolvedPatientId = await getPatientIdByUserId(req.user.id);
      if (!resolvedPatientId) throw new AppError("Patient profile not found.", 404);
    } else {
      if (!data.patientId) throw new AppError("Please select a patient.", 400);
      resolvedPatientId = data.patientId;
    }

    try {
      const insertRes = await query(
        `INSERT INTO appointments (
           patient_id, doctor_id, booked_by_user_id, appointment_date, appointment_time, reason
         )
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          resolvedPatientId,
          data.doctorId,
          req.user.id,
          data.appointmentDate,
          data.appointmentTime,
          data.reason?.trim() || null,
        ]
      );
      res.status(201).json({ id: insertRes.rows[0].id, message: "Appointment booked successfully." });
    } catch (err) {
      if (isPgUniqueViolation(err, "uq_appointments_doctor_slot_active")) {
        throw new AppError(
          "This doctor already has an active appointment at the selected date and time.",
          409
        );
      }
      throw err;
    }
  })
);

router.patch(
  "/:id/status",
  authorizeRoles("admin", "receptionist", "patient"),
  validateBody(statusSchema),
  asyncHandler(async (req, res) => {
    const appointmentId = Number(req.params.id);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) throw new AppError("Invalid appointment ID.", 400);

    const nextStatus = req.validatedBody.status;
    const existingRes = await query(
      `SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = $1 LIMIT 1`,
      [appointmentId]
    );
    const existing = existingRes.rows[0];
    if (!existing) throw new AppError("Appointment not found.", 404);

    if (req.user.role === "patient") {
      const patientId = await getPatientIdByUserId(req.user.id);
      if (!patientId || existing.patient_id !== patientId) {
        throw new AppError("You can only manage your own appointments.", 403);
      }
      if (nextStatus !== "cancelled") {
        throw new AppError("Patients can only cancel appointments.", 403);
      }
      if (existing.status === "completed") {
        throw new AppError("Completed appointments cannot be cancelled.", 400);
      }
    } else if (req.user.role === "receptionist") {
      if (nextStatus === "completed") {
        throw new AppError("Consultations can only be completed by the assigned doctor.", 403);
      }
    }

    try {
      await query(`UPDATE appointments SET status = $1 WHERE id = $2`, [nextStatus, appointmentId]);
      res.json({ message: `Appointment marked as ${nextStatus}.` });
    } catch (err) {
      if (isPgUniqueViolation(err, "uq_appointments_doctor_slot_active")) {
        throw new AppError("Cannot reactivate: another appointment now occupies this slot.", 409);
      }
      throw err;
    }
  })
);

router.patch(
  "/:id/reschedule",
  authorizeRoles("admin", "receptionist"),
  validateBody(rescheduleSchema),
  asyncHandler(async (req, res) => {
    const appointmentId = Number(req.params.id);
    if (!Number.isInteger(appointmentId) || appointmentId <= 0) throw new AppError("Invalid appointment ID.", 400);

    const existingRes = await query(
      `SELECT id, status FROM appointments WHERE id = $1 LIMIT 1`,
      [appointmentId]
    );
    const existing = existingRes.rows[0];
    if (!existing) throw new AppError("Appointment not found.", 404);
    if (existing.status === "completed" || existing.status === "cancelled") {
      throw new AppError("Completed or cancelled appointments cannot be rescheduled.", 400);
    }

    const { appointmentDate, appointmentTime } = req.validatedBody;
    try {
      await query(
        `UPDATE appointments SET appointment_date = $1, appointment_time = $2 WHERE id = $3`,
        [appointmentDate, appointmentTime, appointmentId]
      );
      res.json({ message: "Appointment rescheduled." });
    } catch (err) {
      if (isPgUniqueViolation(err, "uq_appointments_doctor_slot_active")) {
        throw new AppError(
          "This doctor already has an active appointment at the selected date and time.",
          409
        );
      }
      throw err;
    }
  })
);

module.exports = router;
