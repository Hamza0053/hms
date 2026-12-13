import { query, withTransaction } from "@/lib/db";
import type { BillStatus, PaymentMethod, PaymentRow } from "@/types/database";

export interface BillListItem {
  id: number;
  bill_number: string;
  appointment_id: number;
  appointment_date: Date;
  patient_id: number;
  patient_code: string;
  patient_name: string;
  doctor_name: string;
  total_amount: string;
  paid_amount: string;
  status: BillStatus;
  created_at: Date;
}

export interface BillDetail extends BillListItem {
  department_name: string;
  consultation_fee: string;
  additional_charges: string;
  discount: string;
  payments: PaymentRow[];
}

export interface BillableAppointmentOption {
  appointment_id: number;
  appointment_date: Date;
  patient_name: string;
  patient_code: string;
  doctor_name: string;
  consultation_fee: string;
}

export async function listBills(params: {
  search?: string;
  status?: string;
  patientId?: number | null;
  page?: number;
  pageSize?: number;
}): Promise<{ bills: BillListItem[]; total: number }> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.pageSize ?? 10));
  const offset = (page - 1) * pageSize;

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (params.patientId !== undefined && params.patientId !== null) {
    values.push(params.patientId);
    conditions.push(`b.patient_id = $${values.length}`);
  }

  if (
    params.status &&
    ["unpaid", "partially_paid", "paid"].includes(params.status)
  ) {
    values.push(params.status);
    conditions.push(`b.status = $${values.length}`);
  }

  if (params.search && params.search.trim() !== "") {
    values.push(`%${params.search.trim()}%`);
    const idx = values.length;
    conditions.push(
      `(b.bill_number ILIKE $${idx} OR p.full_name ILIKE $${idx} OR p.patient_code ILIKE $${idx})`
    );
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countRes = await query<{ count: string }>(
    `SELECT COUNT(*) AS count
     FROM bills b
     JOIN patients p ON p.id = b.patient_id
     ${whereClause}`,
    values
  );

  const dataValues = [...values, pageSize, offset];
  const dataRes = await query<BillListItem>(
    `SELECT
       b.id,
       b.bill_number,
       b.appointment_id,
       a.appointment_date,
       b.patient_id,
       p.patient_code,
       p.full_name AS patient_name,
       du.full_name AS doctor_name,
       b.total_amount,
       b.paid_amount,
       b.status,
       b.created_at
     FROM bills b
     JOIN appointments a ON a.id = b.appointment_id
     JOIN patients p ON p.id = b.patient_id
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users du ON du.id = d.user_id
     ${whereClause}
     ORDER BY b.created_at DESC, b.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    dataValues
  );

  return {
    bills: dataRes.rows,
    total: Number(countRes.rows[0]?.count ?? 0),
  };
}

export async function getBillDetail(params: {
  billId: number;
  patientId?: number | null;
}): Promise<BillDetail | null> {
  const conditions: string[] = ["b.id = $1"];
  const values: unknown[] = [params.billId];

  if (params.patientId !== undefined && params.patientId !== null) {
    values.push(params.patientId);
    conditions.push(`b.patient_id = $${values.length}`);
  }

  const billRes = await query<Omit<BillDetail, "payments">>(
    `SELECT
       b.id,
       b.bill_number,
       b.appointment_id,
       a.appointment_date,
       b.patient_id,
       p.patient_code,
       p.full_name AS patient_name,
       du.full_name AS doctor_name,
       dep.name AS department_name,
       b.consultation_fee,
       b.additional_charges,
       b.discount,
       b.total_amount,
       b.paid_amount,
       b.status,
       b.created_at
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
  if (!bill) return null;

  const paymentsRes = await query<PaymentRow>(
    `SELECT id, bill_id, amount, payment_method, reference_number, paid_at, recorded_by_user_id, notes
     FROM payments
     WHERE bill_id = $1
     ORDER BY paid_at DESC, id DESC`,
    [bill.id]
  );

  return { ...bill, payments: paymentsRes.rows };
}

export async function listBillableAppointments(): Promise<
  BillableAppointmentOption[]
> {
  const res = await query<BillableAppointmentOption>(
    `SELECT
       a.id AS appointment_id,
       a.appointment_date,
       p.full_name AS patient_name,
       p.patient_code,
       du.full_name AS doctor_name,
       d.consultation_fee
     FROM appointments a
     JOIN patients p ON p.id = a.patient_id
     JOIN doctors d ON d.id = a.doctor_id
     JOIN users du ON du.id = d.user_id
     WHERE a.status IN ('confirmed', 'completed')
       AND NOT EXISTS (SELECT 1 FROM bills b WHERE b.appointment_id = a.id)
     ORDER BY a.appointment_date DESC, a.id DESC
     LIMIT 100`
  );
  return res.rows;
}

export async function createBillForAppointment(params: {
  appointmentId: number;
  additionalCharges: number;
  discount: number;
  createdByUserId: number;
}): Promise<{ id: number; billNumber: string }> {
  return withTransaction(async (client) => {
    const aptRes = await client.query<{
      id: number;
      patient_id: number;
      status: string;
      consultation_fee: string;
    }>(
      `SELECT a.id, a.patient_id, a.status, d.consultation_fee
       FROM appointments a
       JOIN doctors d ON d.id = a.doctor_id
       WHERE a.id = $1
       FOR UPDATE OF a`,
      [params.appointmentId]
    );

    const apt = aptRes.rows[0];
    if (!apt) {
      throw new Error("Appointment not found.");
    }
    if (apt.status === "cancelled" || apt.status === "pending") {
      throw new Error(
        "Bills can only be generated for confirmed or completed appointments."
      );
    }

    const consultationFee = Number(apt.consultation_fee);
    const subtotal = consultationFee + params.additionalCharges;
    if (params.discount > subtotal) {
      throw new Error("Discount cannot exceed consultation fee plus charges.");
    }

    const totalAmount = Number((subtotal - params.discount).toFixed(2));
    const tempNumber = `TMP-${apt.id}-${Date.now()}`;

    const billRes = await client.query<{ id: number }>(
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
        params.additionalCharges,
        params.discount,
        totalAmount,
        totalAmount === 0 ? "paid" : "unpaid",
        params.createdByUserId,
      ]
    );

    const id = billRes.rows[0].id;
    const billNumber = `INV-${String(id).padStart(5, "0")}`;
    await client.query(`UPDATE bills SET bill_number = $1 WHERE id = $2`, [
      billNumber,
      id,
    ]);

    return { id, billNumber };
  });
}

export async function recordPaymentForBill(params: {
  billId: number;
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
  recordedByUserId: number;
}): Promise<{ newStatus: BillStatus }> {
  return withTransaction(async (client) => {
    const billRes = await client.query<{
      id: number;
      total_amount: string;
      paid_amount: string;
      status: BillStatus;
    }>(
      `SELECT id, total_amount, paid_amount, status
       FROM bills
       WHERE id = $1
       FOR UPDATE`,
      [params.billId]
    );

    const bill = billRes.rows[0];
    if (!bill) {
      throw new Error("Bill not found.");
    }
    if (bill.status === "paid") {
      throw new Error("This bill is already fully paid.");
    }

    const total = Number(bill.total_amount);
    const currentPaid = Number(bill.paid_amount);
    const remaining = Number((total - currentPaid).toFixed(2));

    if (params.amount > remaining) {
      throw new Error(
        `Payment exceeds remaining balance (${remaining.toFixed(2)}).`
      );
    }

    await client.query(
      `INSERT INTO payments (
         bill_id, amount, payment_method, reference_number, recorded_by_user_id, notes
       )
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        bill.id,
        params.amount,
        params.paymentMethod,
        params.referenceNumber?.trim() || null,
        params.recordedByUserId,
        params.notes?.trim() || null,
      ]
    );

    const newPaid = Number((currentPaid + params.amount).toFixed(2));
    const newStatus: BillStatus =
      newPaid >= total ? "paid" : "partially_paid";

    await client.query(
      `UPDATE bills SET paid_amount = $1, status = $2 WHERE id = $3`,
      [newPaid, newStatus, bill.id]
    );

    return { newStatus };
  });
}
