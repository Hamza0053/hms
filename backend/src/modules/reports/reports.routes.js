const express = require("express");
const { authenticateUser } = require("../../middleware/authenticate");
const { authorizeRoles } = require("../../middleware/authorize");
const { query } = require("../../utils/db");
const { asyncHandler } = require("../../utils/helpers");

const router = express.Router();
router.use(authenticateUser, authorizeRoles("admin"));

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const [summaryRes, statusRes, deptRes, monthlyRes] = await Promise.all([
      query(
        `SELECT
           (SELECT COALESCE(SUM(paid_amount), 0) FROM bills) AS total_revenue,
           (SELECT COALESCE(SUM(total_amount - paid_amount), 0) FROM bills WHERE status <> 'paid') AS total_outstanding,
           (SELECT COUNT(*) FROM appointments) AS total_appointments,
           (SELECT COUNT(*) FROM patients) AS total_patients`
      ),
      query(
        `SELECT status, COUNT(*) AS count
         FROM appointments
         GROUP BY status
         ORDER BY status ASC`
      ),
      query(
        `SELECT
           dep.name AS department,
           COUNT(DISTINCT a.id) AS appointments,
           COALESCE(SUM(b.paid_amount), 0) AS revenue
         FROM departments dep
         LEFT JOIN doctors d ON d.department_id = dep.id
         LEFT JOIN appointments a ON a.doctor_id = d.id
         LEFT JOIN bills b ON b.appointment_id = a.id
         GROUP BY dep.id, dep.name
         ORDER BY dep.name ASC`
      ),
      query(
        `SELECT
           TO_CHAR(DATE_TRUNC('month', paid_at), 'YYYY-MM') AS month,
           COALESCE(SUM(amount), 0) AS revenue
         FROM payments
         WHERE paid_at >= DATE_TRUNC('month', NOW()) - INTERVAL '5 months'
         GROUP BY DATE_TRUNC('month', paid_at)
         ORDER BY DATE_TRUNC('month', paid_at) ASC`
      ),
    ]);

    const s = summaryRes.rows[0];
    res.json({
      summary: {
        totalRevenueCollected: Number(s?.total_revenue ?? 0),
        totalOutstanding: Number(s?.total_outstanding ?? 0),
        totalAppointments: Number(s?.total_appointments ?? 0),
        totalPatients: Number(s?.total_patients ?? 0),
      },
      byStatus: statusRes.rows.map((r) => ({ status: r.status, count: Number(r.count) })),
      byDepartment: deptRes.rows.map((r) => ({
        department: r.department,
        appointments: Number(r.appointments),
        revenue: Number(r.revenue),
      })),
      monthlyRevenue: monthlyRes.rows.map((r) => ({
        month: r.month,
        revenue: Number(r.revenue),
      })),
    });
  })
);

module.exports = router;
