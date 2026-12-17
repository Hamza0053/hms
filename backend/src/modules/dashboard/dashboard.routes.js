const express = require("express");
const { authenticateUser, getDoctorIdByUserId, getPatientIdByUserId } = require("../../middleware/authenticate");
const { query } = require("../../utils/db");
const { asyncHandler } = require("../../utils/helpers");

const router = express.Router();
router.use(authenticateUser);

router.get(
  "/stats",
  asyncHandler(async (req, res) => {
    const { id: userId, role } = req.user;

    if (role === "admin") {
      const result = await query(
        `SELECT
           (SELECT COUNT(*) FROM patients) AS total_patients,
           (SELECT COUNT(*) FROM doctors) AS total_doctors,
           (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
           (SELECT COUNT(*) FROM bills WHERE status IN ('unpaid', 'partially_paid')) AS unpaid_bills_count`
      );
      const row = result.rows[0];
      return res.json({
        role,
        stats: {
          totalPatients: Number(row?.total_patients ?? 0),
          totalDoctors: Number(row?.total_doctors ?? 0),
          todaysAppointments: Number(row?.todays_appointments ?? 0),
          unpaidBillsCount: Number(row?.unpaid_bills_count ?? 0),
        },
      });
    }

    if (role === "receptionist") {
      const result = await query(
        `SELECT
           (SELECT COUNT(*) FROM patients) AS total_patients,
           (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
           (SELECT COUNT(*) FROM appointments WHERE status = 'pending') AS pending_appointments,
           (SELECT COUNT(*) FROM bills WHERE status IN ('unpaid', 'partially_paid')) AS unpaid_bills_count`
      );
      const row = result.rows[0];
      return res.json({
        role,
        stats: {
          totalPatients: Number(row?.total_patients ?? 0),
          todaysAppointments: Number(row?.todays_appointments ?? 0),
          pendingAppointments: Number(row?.pending_appointments ?? 0),
          unpaidBillsCount: Number(row?.unpaid_bills_count ?? 0),
        },
      });
    }

    if (role === "doctor") {
      const doctorId = await getDoctorIdByUserId(userId);
      if (!doctorId) {
        return res.json({
          role,
          stats: { todaysAppointments: 0, upcomingAppointments: 0, completedConsultations: 0 },
        });
      }
      const result = await query(
        `SELECT
           (SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
           (SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND appointment_date >= CURRENT_DATE AND status IN ('pending', 'confirmed')) AS upcoming_appointments,
           (SELECT COUNT(*) FROM medical_records WHERE doctor_id = $1) AS completed_consultations`,
        [doctorId]
      );
      const row = result.rows[0];
      return res.json({
        role,
        stats: {
          todaysAppointments: Number(row?.todays_appointments ?? 0),
          upcomingAppointments: Number(row?.upcoming_appointments ?? 0),
          completedConsultations: Number(row?.completed_consultations ?? 0),
        },
      });
    }

    const patientId = await getPatientIdByUserId(userId);
    if (!patientId) {
      return res.json({
        role,
        stats: { upcomingAppointments: 0, totalMedicalRecords: 0, unpaidBalance: "0.00" },
      });
    }
    const result = await query(
      `SELECT
         (SELECT COUNT(*) FROM appointments WHERE patient_id = $1 AND appointment_date >= CURRENT_DATE AND status IN ('pending', 'confirmed')) AS upcoming_appointments,
         (SELECT COUNT(*) FROM medical_records WHERE patient_id = $1) AS total_medical_records,
         (SELECT COALESCE(SUM(total_amount - paid_amount), 0) FROM bills WHERE patient_id = $1 AND status <> 'paid') AS unpaid_balance`,
      [patientId]
    );
    const row = result.rows[0];
    return res.json({
      role,
      stats: {
        upcomingAppointments: Number(row?.upcoming_appointments ?? 0),
        totalMedicalRecords: Number(row?.total_medical_records ?? 0),
        unpaidBalance: row?.unpaid_balance ?? "0.00",
      },
    });
  })
);

module.exports = router;
