const express = require("express");
const { z } = require("zod");
const { authenticateUser, getPatientIdByUserId } = require("../../middleware/authenticate");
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

const generateBillSchema = z.object({
  appointmentId: z.coerce.number().int().positive("Select an appointment."),
  additionalCharges: z.coerce.number().nonnegative("Additional charges cannot be negative.").default(0),
  discount: z.coerce.number().nonnegative("Discount cannot be negative.").default(0),
});

const recordPaymentSchema = z.object({
  amount: z.coerce.number().positive("Payment amount must be greater than 0."),
  paymentMethod: z.enum(["cash", "card", "bank_transfer"]),
  referenceNumber: z.string().trim().max(100).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/billable-appointments",
  authorizeRoles("admin", "receptionist"),
  asyncHandler(async (_req, res) => {
    const result = await query(
      `SELECT
         a.id AS appointment_id, a.appointment_date,
         p.full_name AS patient_name, p.patient_code,
         du.full_name AS doctor_name, d.consultation_fee
       FROM appointments a
       JOIN patients p ON p.id = a.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       WHERE a.status IN ('confirmed', 'completed')
         AND NOT EXISTS (SELECT 1 FROM bills b WHERE b.appointment_id = a.id)
       ORDER BY a.appointment_date DESC, a.id DESC
       LIMIT 100`
    );
    res.json({ appointments: result.rows });
  })
);

router.get(
  "/",
  authorizeRoles("admin", "receptionist", "patient"),
  asyncHandler(async (req, res) => {
    const { page, pageSize, offset } = parsePagination(req.query, 10);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const patientId = req.user.role === "patient" ? await getPatientIdByUserId(req.user.id) : null;

    if (req.user.role === "patient" && !patientId) {
      return res.json({ bills: [], total: 0, page, pageSize, totalPages: 1 });
    }

    const conditions = [];
    const values = [];

    if (patientId !== null) {
      values.push(patientId);
      conditions.push(`b.patient_id = $${values.length}`);
    }
    if (status && ["unpaid", "partially_paid", "paid"].includes(status)) {
      values.push(status);
      conditions.push(`b.status = $${values.length}`);
    }
    if (search) {
      values.push(`%${search}%`);
      const idx = values.length;
      conditions.push(`(b.bill_number ILIKE $${idx} OR p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx})`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*) AS count
       FROM bills b
       JOIN patients p ON p.id = b.patient_id
       ${whereClause}`,
      values
    );

    const dataRes = await query(
      `SELECT
         b.id, b.bill_number, b.appointment_id, a.appointment_date,
         b.patient_id, p.patient_code, p.full_name AS patient_name,
         du.full_name AS doctor_name, b.total_amount, b.paid_amount,
         b.status, b.created_at
       FROM bills b
       JOIN appointments a ON a.id = b.appointment_id
       JOIN patients p ON p.id = b.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       ${whereClause}
       ORDER BY b.created_at DESC, b.id DESC
       LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, pageSize, offset]
    );

    const total = Number(countRes.rows[0]?.count ?? 0);
    res.json({
      bills: dataRes.rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  })
);

router.get(
  "/:id",
  authorizeRoles("admin", "receptionist", "patient"),
  asyncHandler(async (req, res) => {
    const billId = Number(req.params.id);
    if (!Number.isInteger(billId) || billId <= 0) throw new AppError("Invalid bill ID.", 400);

    const patientId = req.user.role === "patient" ? await getPatientIdByUserId(req.user.id) : null;
    if (req.user.role === "patient" && !patientId) throw new AppError("Bill not found.", 404);

    const conditions = ["b.id = $1"];
    const values = [billId];
    if (patientId !== null) {
      values.push(patientId);
      conditions.push(`b.patient_id = $${values.length}`);
    }

    const billRes = await query(
      `SELECT
         b.id, b.bill_number, b.appointment_id, a.appointment_date,
         b.patient_id, p.patient_code, p.full_name AS patient_name,
         du.full_name AS doctor_name, dep.name AS department_name,
         b.consultation_fee, b.additional_charges, b.discount,
         b.total_amount, b.paid_amount, b.status, b.created_at
       FROM bills b
       JOIN appointments a ON a.id = b.appointment_id
       JOIN patients p ON p.id = b.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
       JOIN departments dep ON dep.id = d.department_id
       WHERE ${conditions.join(" AND ")}
       LIMIT 1`,
      values
    );

    const bill = billRes.rows[0];
    if (!bill) throw new AppError("Bill not found.", 404);

    const paymentsRes = await query(
      `SELECT id, bill_id, amount, payment_method, reference_number, paid_at, recorded_by_user_id, notes
       FROM payments
       WHERE bill_id = $1
       ORDER BY paid_at DESC, id DESC`,
      [bill.id]
    );

    res.json({ bill: { ...bill, payments: paymentsRes.rows } });
  })
);

router.post(
  "/",
  authorizeRoles("admin", "receptionist"),
  validateBody(generateBillSchema),
  asyncHandler(async (req, res) => {
    const { appointmentId, additionalCharges, discount } = req.validatedBody;
    try {
      const created = await withTransaction(async (client) => {
        const aptRes = await client.query(
          `SELECT a.id, a.patient_id, a.status, d.consultation_fee
           FROM appointments a
           JOIN doctors d ON d.id = a.doctor_id
           WHERE a.id = $1
           FOR UPDATE OF a`,
          [appointmentId]
        );
        const apt = aptRes.rows[0];
        if (!apt) throw new AppError("Appointment not found.", 404);
        if (apt.status === "cancelled" || apt.status === "pending") {
          throw new AppError("Bills can only be generated for confirmed or completed appointments.", 400);
        }

        const consultationFee = Number(apt.consultation_fee);
        const subtotal = consultationFee + additionalCharges;
        if (discount > subtotal) {
          throw new AppError("Discount cannot exceed consultation fee plus charges.", 400);
        }

        const totalAmount = Number((subtotal - discount).toFixed(2));
        const tempNumber = `TMP-${apt.id}-${Date.now()}`;

        const billRes = await client.query(
          `INSERT INTO bills (
             appointment_id, patient_id, bill_number, consultation_fee,
             additional_charges, discount, total_amount, paid_amount, status, created_by_user_id
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, 0, $8, $9)
           RETURNING id`,
          [
            apt.id,
            apt.patient_id,
            tempNumber,
            consultationFee,
            additionalCharges,
            discount,
            totalAmount,
            totalAmount === 0 ? "paid" : "unpaid",
            req.user.id,
          ]
        );

        const id = billRes.rows[0].id;
        const billNumber = `INV-${String(id).padStart(5, "0")}`;
        await client.query(`UPDATE bills SET bill_number = $1 WHERE id = $2`, [billNumber, id]);
        return { id, billNumber };
      });

      res.status(201).json({ ...created, message: `Bill generated (${created.billNumber}).` });
    } catch (err) {
      if (isPgUniqueViolation(err)) {
        throw new AppError("A bill already exists for this appointment.", 409);
      }
      throw err;
    }
  })
);

router.post(
  "/:id/payments",
  authorizeRoles("admin", "receptionist"),
  validateBody(recordPaymentSchema),
  asyncHandler(async (req, res) => {
    const billId = Number(req.params.id);
    if (!Number.isInteger(billId) || billId <= 0) throw new AppError("Invalid bill ID.", 400);

    const { amount, paymentMethod, referenceNumber, notes } = req.validatedBody;
    const result = await withTransaction(async (client) => {
      const billRes = await client.query(
        `SELECT id, total_amount, paid_amount, status
         FROM bills
         WHERE id = $1
         FOR UPDATE`,
        [billId]
      );
      const bill = billRes.rows[0];
      if (!bill) throw new AppError("Bill not found.", 404);
      if (bill.status === "paid") throw new AppError("This bill is already fully paid.", 400);

      const total = Number(bill.total_amount);
      const currentPaid = Number(bill.paid_amount);
      const remaining = Number((total - currentPaid).toFixed(2));
      if (amount > remaining) {
        throw new AppError(`Payment exceeds remaining balance (${remaining.toFixed(2)}).`, 400);
      }

      await client.query(
        `INSERT INTO payments (
           bill_id, amount, payment_method, reference_number, recorded_by_user_id, notes
         )
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          bill.id,
          amount,
          paymentMethod,
          referenceNumber?.trim() || null,
          req.user.id,
          notes?.trim() || null,
        ]
      );

      const newPaid = Number((currentPaid + amount).toFixed(2));
      const newStatus = newPaid >= total ? "paid" : "partially_paid";

      await client.query(`UPDATE bills SET paid_amount = $1, status = $2 WHERE id = $3`, [
        newPaid,
        newStatus,
        bill.id,
      ]);

      return { newStatus };
    });

    res.status(201).json({
      ...result,
      message: `Payment recorded. Bill status is now ${result.newStatus.replace("_", " ")}.`,
    });
  })
);

module.exports = router;
