const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const { authenticateUser } = require("../../middleware/authenticate");
const { authorizeRoles } = require("../../middleware/authorize");
const { validateBody } = require("../../middleware/validate");
const { query } = require("../../utils/db");
const { withTransaction } = require("../../utils/transaction");
const { AppError, asyncHandler } = require("../../utils/helpers");

const createStaffUserSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required.").max(150),
    email: z.string().trim().email("Please enter a valid email address.").max(255),
    phone: z.string().trim().max(30).optional().or(z.literal("")),
    password: z.string().min(6, "Password must be at least 6 characters.").max(100),
    role: z.enum(["admin", "receptionist", "doctor"]),
    departmentId: z.coerce.number().int().positive().optional(),
    specialization: z.string().trim().max(150).optional().or(z.literal("")),
    qualification: z.string().trim().max(150).optional().or(z.literal("")),
    consultationFee: z.coerce.number().nonnegative().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "doctor") {
      if (!data.departmentId) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Department is required for doctors.", path: ["departmentId"] });
      if (!data.specialization) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Specialization is required for doctors.", path: ["specialization"] });
      if (!data.qualification) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Qualification is required for doctors.", path: ["qualification"] });
      if (data.consultationFee === undefined) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Consultation fee is required for doctors.", path: ["consultationFee"] });
    }
  });

const statusSchema = z.object({
  isActive: z.boolean(),
});

const resetPasswordSchema = z.object({
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
});

const router = express.Router();
router.use(authenticateUser, authorizeRoles("admin"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT id, email, full_name, phone, role, is_active, created_at
       FROM users
       ORDER BY created_at DESC, id DESC`
    );
    res.json({ users: result.rows });
  })
);

router.post(
  "/",
  validateBody(createStaffUserSchema),
  asyncHandler(async (req, res) => {
    const data = req.validatedBody;
    const existing = await query(
      `SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1`,
      [data.email.trim().toLowerCase()]
    );
    if (existing.rows[0]) {
      throw new AppError("A user with this email already exists.", 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await withTransaction(async (client) => {
      const userRes = await client.query(
        `INSERT INTO users (email, password_hash, full_name, phone, role)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [
          data.email.trim().toLowerCase(),
          passwordHash,
          data.fullName.trim(),
          data.phone?.trim() || null,
          data.role,
        ]
      );
      const userId = userRes.rows[0].id;

      if (data.role === "doctor") {
        await client.query(
          `INSERT INTO doctors (user_id, department_id, specialization, qualification, consultation_fee)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            userId,
            data.departmentId,
            data.specialization?.trim(),
            data.qualification?.trim(),
            data.consultationFee ?? 0,
          ]
        );
      }

      return { userId };
    });

    res.status(201).json({ ...created, message: "Staff account created successfully." });
  })
);

router.patch(
  "/:id/status",
  validateBody(statusSchema),
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) throw new AppError("Invalid user ID.", 400);

    const { isActive } = req.validatedBody;
    if (req.user.id === userId && !isActive) {
      throw new AppError("You cannot deactivate your own account.", 400);
    }

    const result = await query(`UPDATE users SET is_active = $1 WHERE id = $2`, [isActive, userId]);
    if (result.rowCount === 0) throw new AppError("User not found.", 404);

    res.json({ message: isActive ? "User activated." : "User deactivated." });
  })
);

router.patch(
  "/:id/password",
  validateBody(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) throw new AppError("Invalid user ID.", 400);

    const passwordHash = await bcrypt.hash(req.validatedBody.password, 10);
    const result = await query(
      `UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING email`,
      [passwordHash, userId]
    );
    if (result.rowCount === 0) throw new AppError("User not found.", 404);

    res.json({
      email: result.rows[0].email,
      message: "Password updated successfully.",
    });
  })
);

module.exports = router;
