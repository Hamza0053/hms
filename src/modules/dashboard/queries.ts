import { query } from "@/lib/db";
import { getDoctorIdByUserId, getPatientIdByUserId } from "@/lib/rbac";

export interface AdminOverviewStats {
  totalPatients: number;
  totalDoctors: number;
  todaysAppointments: number;
  unpaidBillsCount: number;
}

export interface ReceptionistOverviewStats {
  totalPatients: number;
  todaysAppointments: number;
  pendingAppointments: number;
  unpaidBillsCount: number;
}

export interface DoctorOverviewStats {
  todaysAppointments: number;
  upcomingAppointments: number;
  completedConsultations: number;
}

export interface PatientOverviewStats {
  upcomingAppointments: number;
  totalMedicalRecords: number;
  unpaidBalance: string;
}

export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const result = await query<{
    total_patients: string;
    total_doctors: string;
    todays_appointments: string;
    unpaid_bills_count: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM patients) AS total_patients,
       (SELECT COUNT(*) FROM doctors) AS total_doctors,
       (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
       (SELECT COUNT(*) FROM bills WHERE status IN ('unpaid', 'partially_paid')) AS unpaid_bills_count`
  );
  const row = result.rows[0];
  return {
    totalPatients: Number(row?.total_patients ?? 0),
    totalDoctors: Number(row?.total_doctors ?? 0),
    todaysAppointments: Number(row?.todays_appointments ?? 0),
    unpaidBillsCount: Number(row?.unpaid_bills_count ?? 0),
  };
}

export async function getReceptionistOverviewStats(): Promise<ReceptionistOverviewStats> {
  const result = await query<{
    total_patients: string;
    todays_appointments: string;
    pending_appointments: string;
    unpaid_bills_count: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM patients) AS total_patients,
       (SELECT COUNT(*) FROM appointments WHERE appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
       (SELECT COUNT(*) FROM appointments WHERE status = 'pending') AS pending_appointments,
       (SELECT COUNT(*) FROM bills WHERE status IN ('unpaid', 'partially_paid')) AS unpaid_bills_count`
  );
  const row = result.rows[0];
  return {
    totalPatients: Number(row?.total_patients ?? 0),
    todaysAppointments: Number(row?.todays_appointments ?? 0),
    pendingAppointments: Number(row?.pending_appointments ?? 0),
    unpaidBillsCount: Number(row?.unpaid_bills_count ?? 0),
  };
}

export async function getDoctorOverviewStats(
  userId: number
): Promise<DoctorOverviewStats> {
  const doctorId = await getDoctorIdByUserId(userId);
  if (!doctorId) {
    return {
      todaysAppointments: 0,
      upcomingAppointments: 0,
      completedConsultations: 0,
    };
  }

  const result = await query<{
    todays_appointments: string;
    upcoming_appointments: string;
    completed_consultations: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND appointment_date = CURRENT_DATE AND status <> 'cancelled') AS todays_appointments,
       (SELECT COUNT(*) FROM appointments WHERE doctor_id = $1 AND appointment_date >= CURRENT_DATE AND status IN ('pending', 'confirmed')) AS upcoming_appointments,
       (SELECT COUNT(*) FROM medical_records WHERE doctor_id = $1) AS completed_consultations`,
    [doctorId]
  );
  const row = result.rows[0];
  return {
    todaysAppointments: Number(row?.todays_appointments ?? 0),
    upcomingAppointments: Number(row?.upcoming_appointments ?? 0),
    completedConsultations: Number(row?.completed_consultations ?? 0),
  };
}

export async function getPatientOverviewStats(
  userId: number
): Promise<PatientOverviewStats> {
  const patientId = await getPatientIdByUserId(userId);
  if (!patientId) {
    return {
      upcomingAppointments: 0,
      totalMedicalRecords: 0,
      unpaidBalance: "0.00",
    };
  }

  const result = await query<{
    upcoming_appointments: string;
    total_medical_records: string;
    unpaid_balance: string;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM appointments WHERE patient_id = $1 AND appointment_date >= CURRENT_DATE AND status IN ('pending', 'confirmed')) AS upcoming_appointments,
       (SELECT COUNT(*) FROM medical_records WHERE patient_id = $1) AS total_medical_records,
       (SELECT COALESCE(SUM(total_amount - paid_amount), 0) FROM bills WHERE patient_id = $1 AND status <> 'paid') AS unpaid_balance`,
    [patientId]
  );
  const row = result.rows[0];
  return {
    upcomingAppointments: Number(row?.upcoming_appointments ?? 0),
    totalMedicalRecords: Number(row?.total_medical_records ?? 0),
    unpaidBalance: row?.unpaid_balance ?? "0.00",
  };
}
