export type UserRole = "admin" | "receptionist" | "doctor" | "patient";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled";

export type BillStatus = "unpaid" | "partially_paid" | "paid";

export type PaymentMethod = "cash" | "card" | "bank_transfer";

export type Gender = "male" | "female" | "other";

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-";

export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface DepartmentRow {
  id: number;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface DoctorRow {
  id: number;
  user_id: number;
  department_id: number;
  specialization: string;
  qualification: string;
  consultation_fee: string;
  available_days: string;
  start_time: string;
  end_time: string;
  created_at: Date;
  updated_at: Date;
}

export interface PatientRow {
  id: number;
  user_id: number | null;
  patient_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  date_of_birth: Date | null;
  gender: Gender | null;
  blood_group: BloodGroup | null;
  address: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface AppointmentRow {
  id: number;
  patient_id: number;
  doctor_id: number;
  booked_by_user_id: number;
  appointment_date: Date;
  appointment_time: string;
  status: AppointmentStatus;
  reason: string | null;
  notes: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface MedicalRecordRow {
  id: number;
  appointment_id: number;
  patient_id: number;
  doctor_id: number;
  symptoms: string;
  diagnosis: string;
  treatment_notes: string | null;
  follow_up_date: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface PrescriptionRow {
  id: number;
  medical_record_id: number;
  patient_id: number;
  doctor_id: number;
  instructions: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface PrescriptionItemRow {
  id: number;
  prescription_id: number;
  medication_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes: string | null;
}

export interface BillRow {
  id: number;
  appointment_id: number;
  patient_id: number;
  bill_number: string;
  consultation_fee: string;
  additional_charges: string;
  discount: string;
  total_amount: string;
  paid_amount: string;
  status: BillStatus;
  created_by_user_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface PaymentRow {
  id: number;
  bill_id: number;
  amount: string;
  payment_method: PaymentMethod;
  reference_number: string | null;
  paid_at: Date;
  recorded_by_user_id: number;
  notes: string | null;
}
