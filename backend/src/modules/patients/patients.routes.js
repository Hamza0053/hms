const express = require("express");
const bcrypt = require("bcryptjs");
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
const { AppError, asyncHandler, parsePagination } = require("../../utils/helpers");

const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(150),
  phone: z.string().trim().min(7, "Phone number is required.").max(30),
  email: z.string().trim().email("Invalid email.").max(255).optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional().or(z.literal("")),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional().or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  emergencyContactName: z.string().trim().max(150).optional().or(z.literal("")),
  emergencyContactPhone: z.string().trim().max(30).optional().or(z.literal("")),
});

const createPatientSchema = patientSchema
  .extend({
    createLogin: z.boolean().optional().default(false),
    password: z.string().max(100).optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.createLogin) {
      if (!data.email || !data.email.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Email is required to create a portal login.",
          path: ["email"],
        });
      }
      if (!data.password || data.password.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Password must be at least 6 characters.",
          path: ["password"],
        });
      }
    }
  });

async function updatePatientById(id, p) {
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
      p.fullName.trim(),
      p.phone.trim(),
      p.email?.trim() || null,
      p.dateOfBirth || null,
      p.gender || null,
      p.bloodGroup || null,
      p.address?.trim() || null,
      p.emergencyContactName?.trim() || null,
      p.emergencyContactPhone?.trim() || null,
      id,
    ]
  );
}

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/options",
  authorizeRoles("admin", "receptionist"),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT id, patient_code, full_name FROM patients ORDER BY full_name ASC LIMIT 200`
    );
    res.json({ patients: result.rows });
  })
);

router.get(
  "/me",
  authorizeRoles("patient"),
  asyncHandler(async (req, res) => {
    const patientId = await getPatientIdByUserId(req.user.id);
    if (!patientId) throw new AppError("Patient profile not found.", 404);
    const result = await query(`SELECT * FROM patients WHERE id = $1 LIMIT 1`, [patientId]);
    if (!result.rows[0]) throw new AppError("Patient profile not found.", 404);
    res.json({ patient: result.rows[0] });
  })
);

router.put(
  "/me",
  authorizeRoles("patient"),
  validateBody(patientSchema),
  asyncHandler(async (req, res) => {
    const patientId = await getPatientIdByUserId(req.user.id);
    if (!patientId) throw new AppError("Patient profile not found.", 404);
    await updatePatientById(patientId, req.validatedBody);
    res.json({ message: "Profile updated successfully." });
  })
);

router.get(
  "/",
  authorizeRoles("admin", "receptionist", "doctor"),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = parsePagination(req.query, 10);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const gender = typeof req.query.gender === "string" ? req.query.gender.trim() : "";
    const doctorId = req.user.role === "doctor" ? await getDoctorIdByUserId(req.user.id) : null;

    if (req.user.role === "doctor" && !doctorId) {
      return res.json({ patients: [], total: 0, page, pageSize, totalPages: 1 });
    }

    const conditions = [];
    const values = [];

    if (doctorId !== null) {
      values.push(doctorId);
      conditions.push(`EXISTS (SELECT 1 FROM appointments a WHERE a.patient_id = p.id AND a.doctor_id = $${values.length})`);
    }
    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(`(p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx} OR p.phone ILIKE $${idx})`);
    }
    if (gender && ["male", "female", "other"].includes(gender)) {
      values.push(gender);
      conditions.push(`p.gender = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(`SELECT COUNT(*) AS count FROM patients p ${whereClause}`, values);
    const dataRes = await query(
      `SELECT p.*, u.email AS login_email, u.is_active AS login_active
       FROM patients p
       LEFT JOIN users u ON u.id = p.user_id
       ${whereClause}
       ORDER BY p.created_at DESC, p.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset]
    );

    const total = Number(countRes.rows[0]?.count ?? 0);
    res.json({
      patients: dataRes.rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  })
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist", "doctor"),
  asyncHandler(async (req, res) => {
    const patientId = Number(req.params.id);
    if (!Number.isInteger(patientId) || patientId <= 0) throw new AppError("Invalid patient ID.", 400);

    const doctorId = req.user.role === "doctor" ? await getDoctorIdByUserId(req.user.id) : null;
    if (req.user.role === "doctor" && !doctorId) throw new AppError("Patient not found.", 404);

    const patientRes =
      doctorId !== null
        ? await query(
            `SELECT p.*
             FROM patients p
             WHERE p.id = $1
               AND EXISTS (SELECT 1 FROM appointments a WHERE a.patient_id = p.id AND a.doctor_id = $2)
             LIMIT 1`,
            [patientId, doctorId]
          )
        : await query(`SELECT * FROM patients WHERE id = $1 LIMIT 1`, [patientId]);

    const patient = patientRes.rows[0];
    if (!patient) throw new AppError("Patient not found.", 404);

    const aptConditions = ["a.patient_id = $1"];
    const aptValues = [patient.id];
    if (doctorId !== null) {
      aptValues.push(doctorId);
      aptConditions.push(`a.doctor_id = $${aptValues.length}`);
    }

    const aptRes = await query(
      `SELECT
         a.id, a.appointment_date, a.appointment_time, a.status, a.reason,
         du.full_name AS doctor_name, dep.name AS department_name,
         mr.id AS medical_record_id
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       JOIN departments dep ON dep.id = d.department_id
       LEFT JOIN medical_records mr ON mr.appointment_id = a.id
       WHERE ${aptConditions.join(" AND ")}
       ORDER BY a.appointment_date DESC, a.appointment_time DESC
       LIMIT 20`,
      aptValues
    );

    let clinicalHistory = [];
    if (req.user.role === "admin" || req.user.role === "doctor") {
      const recRes = await query(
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
        [patient.id]
      );

      const records = recRes.rows;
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
      clinicalHistory = records.map((r) => ({
        ...r,
        items: r.prescription_id ? itemsByPrescription.get(r.prescription_id) || [] : [],
      }));
    }

    res.json({ patient, appointments: aptRes.rows, clinicalHistory });
  })
);

router.post(
  "/",
  authorizeRoles("admin", "receptionist"),
  validateBody(createPatientSchema),
  asyncHandler(async (req, res) => {
    const p = req.validatedBody;
    const created = await withTransaction(async (client) => {
      let userId = null;

      if (p.createLogin) {
        const normalizedEmail = p.email.trim().toLowerCase();
        const existingUser = await client.query(
          `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
          [normalizedEmail]
        );
        if (existingUser.rows[0]) {
          throw new AppError("An account with this email already exists.", 409);
        }

        const passwordHash = await bcrypt.hash(p.password, 10);
        const userRes = await client.query(
          `INSERT INTO users (email, password_hash, full_name, phone, role)
           VALUES ($1, $2, $3, $4, 'patient')
           RETURNING id`,
          [normalizedEmail, passwordHash, p.fullName.trim(), p.phone.trim()]
        );
        userId = userRes.rows[0].id;
      }

      const tempCode = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const insertRes = await client.query(
        `INSERT INTO patients (
           user_id, patient_code, full_name, phone, email, date_of_birth,
           gender, blood_group, address, emergency_contact_name, emergency_contact_phone
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING id`,
        [
          userId,
          tempCode,
          p.fullName.trim(),
          p.phone.trim(),
          p.email?.trim() ? p.email.trim().toLowerCase() : null,
          p.dateOfBirth || null,
          p.gender || null,
          p.bloodGroup || null,
          p.address?.trim() || null,
          p.emergencyContactName?.trim() || null,
          p.emergencyContactPhone?.trim() || null,
        ]
      );
      const id = insertRes.rows[0].id;
      const patientCode = `PAT-${String(id).padStart(5, "0")}`;
      await client.query(`UPDATE patients SET patient_code = $1 WHERE id = $2`, [patientCode, id]);
      return { id, patientCode, userId };
    });

    res.status(201).json({
      id: created.id,
      patientCode: created.patientCode,
      portalLoginCreated: Boolean(created.userId),
      message: created.userId
        ? `Patient registered (${created.patientCode}) with portal login.`
        : `Patient registered (${created.patientCode}).`,
    });
  })
);

router.put(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  validateBody(patientSchema),
  asyncHandler(async (req, res) => {
    const patientId = Number(req.params.id);
    if (!Number.isInteger(patientId) || patientId <= 0) throw new AppError("Invalid patient ID.", 400);

    const existing = await query(`SELECT id FROM patients WHERE id = $1 LIMIT 1`, [patientId]);
    if (!existing.rows[0]) throw new AppError("Patient not found.", 404);

    await updatePatientById(patientId, req.validatedBody);
    res.json({ message: "Patient details updated." });
  })
);

const resetPatientPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

router.patch(
  "/:id/password",
  authorizeRoles("admin"),
  validateBody(resetPatientPasswordSchema),
  asyncHandler(async (req, res) => {
    const patientId = Number(req.params.id);
    if (!Number.isInteger(patientId) || patientId <= 0) throw new AppError("Invalid patient ID.", 400);

    const patRes = await query(`SELECT user_id FROM patients WHERE id = $1 LIMIT 1`, [patientId]);
    const pat = patRes.rows[0];
    if (!pat) throw new AppError("Patient not found.", 404);
    if (!pat.user_id) throw new AppError("This patient does not have a portal login account.", 400);

    const passwordHash = await bcrypt.hash(req.validatedBody.password, 10);
    const uRes = await query(
      `UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING email`,
      [passwordHash, pat.user_id]
    );
    if (uRes.rowCount === 0) throw new AppError("Linked user account not found.", 404);

    res.json({
      email: uRes.rows[0].email,
      message: "Patient password updated successfully.",
    });
  })
);

module.exports = router;
