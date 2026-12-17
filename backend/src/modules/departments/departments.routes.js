const express = require("express");
const { z } = require("zod");
const { authenticateUser } = require("../../middleware/authenticate");
const { authorizeRoles } = require("../../middleware/authorize");
const { validateBody } = require("../../middleware/validate");
const { query } = require("../../utils/db");
const { AppError, asyncHandler, isPgUniqueViolation } = require("../../utils/helpers");

const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name must be at least 2 characters.").max(100),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/",
  authorizeRoles("admin", "receptionist"),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT d.id, d.name, d.description, d.created_at, COUNT(doc.id) AS doctor_count
       FROM departments d
       LEFT JOIN doctors doc ON doc.department_id = d.id
       GROUP BY d.id
       ORDER BY d.name ASC`
    );
    res.json({
      departments: result.rows.map((row) => ({
        ...row,
        doctor_count: Number(row.doctor_count),
      })),
    });
  })
);

router.post(
  "/",
  authorizeRoles("admin"),
  validateBody(departmentSchema),
  asyncHandler(async (req, res) => {
    const { name, description } = req.validatedBody;
    try {
      const result = await query(
        `INSERT INTO departments (name, description) VALUES ($1, $2) RETURNING *`,
        [name.trim(), description?.trim() || null]
      );
      res.status(201).json({ department: result.rows[0], message: "Department created." });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new AppError("A department with this name already exists.", 409);
      }
      throw err;
    }
  })
);

router.put(
  "/:id",
  authorizeRoles("admin"),
  validateBody(departmentSchema),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid department ID.", 400);

    const { name, description } = req.validatedBody;
    try {
      const result = await query(
        `UPDATE departments SET name = $1, description = $2 WHERE id = $3 RETURNING *`,
        [name.trim(), description?.trim() || null, id]
      );
      if (result.rowCount === 0) throw new AppError("Department not found.", 404);
      res.json({ department: result.rows[0], message: "Department updated." });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new AppError("A department with this name already exists.", 409);
      }
      throw err;
    }
  })
);

router.delete(
  "/:id",
  authorizeRoles("admin"),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) throw new AppError("Invalid department ID.", 400);

    const countRes = await query(
      `SELECT COUNT(*) AS count FROM doctors WHERE department_id = $1`,
      [id]
    );
    if (Number(countRes.rows[0]?.count ?? 0) > 0) {
      throw new AppError("Cannot delete a department that still has assigned doctors.", 400);
    }

    const delRes = await query(`DELETE FROM departments WHERE id = $1`, [id]);
    if (delRes.rowCount === 0) throw new AppError("Department not found.", 404);
    res.json({ message: "Department deleted." });
  })
);

module.exports = router;
