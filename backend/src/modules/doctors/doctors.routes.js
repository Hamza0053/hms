const express = require("express");
const { z } = require("zod");
const { authenticateUser } = require("../../middleware/authenticate");
const { authorizeRoles } = require("../../middleware/authorize");
const { validateBody } = require("../../middleware/validate");
const { query } = require("../../utils/db");
const { AppError, asyncHandler, parsePagination } = require("../../utils/helpers");

const updateDoctorSchema = z
  .object({
    departmentId: z.coerce.number().int().positive("Select a department."),
    specialization: z.string().trim().min(2).max(150),
    qualification: z.string().trim().min(2).max(150),
    consultationFee: z.coerce.number().nonnegative("Fee must be >= 0."),
    availableDays: z.string().trim().min(2).max(100),
    startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid start time."),
    endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid end time."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/options",
  authorizeRoles("admin", "receptionist", "patient"),
  asyncHandler(async (_req, res) => {
    const result = await query(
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
    res.json({ doctors: result.rows });
  })
);

router.get(
  "/",
  authorizeRoles("admin", "receptionist"),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = parsePagination(req.query, 10);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const departmentId = req.query.departmentId ? Number(req.query.departmentId) : null;

    const conditions = [];
    const values = [];

    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(`(u.full_name ILIKE $${idx} OR d.specialization ILIKE $${idx} OR dep.name ILIKE $${idx})`);
    }
    if (departmentId && Number.isInteger(departmentId) && departmentId > 0) {
      values.push(departmentId);
      conditions.push(`d.department_id = $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*) AS count
       FROM doctors d
       JOIN users u ON u.id = d.user_id
       JOIN departments dep ON dep.id = d.department_id
       ${whereClause}`,
      values
    );

    const dataRes = await query(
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
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset]
    );

    const total = Number(countRes.rows[0]?.count ?? 0);
    res.json({
      doctors: dataRes.rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  })
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist"),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid doctor ID.", 400);

    const result = await query(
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
    const doctor = result.rows[0];
    if (!doctor) throw new AppError("Doctor not found.", 404);
    res.json({ doctor });
  })
);

router.put(
  "/:id",
  authorizeRoles("admin"),
  validateBody(updateDoctorSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid doctor ID.", 400);

    const d = req.validatedBody;
    const result = await query(
      `UPDATE doctors
       SET department_id = $1,
           specialization = $2,
           qualification = $3,
           consultation_fee = $4,
           available_days = $5,
           start_time = $6,
           end_time = $7
       WHERE id = $8`,
      [d.departmentId, d.specialization, d.qualification, d.consultationFee, d.availableDays, d.startTime, d.endTime, id]
    );
    if (result.rowCount === 0) throw new AppError("Doctor not found.", 404);
    res.json({ message: "Doctor profile and schedule updated." });
  })
);

module.exports = router;
