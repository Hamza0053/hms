import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPatientIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatCurrency, formatDate } from "@/lib/utils";
import { PrintReceiptButton } from "@/modules/billing/components/print-receipt-button";
import { RecordPaymentModal } from "@/modules/billing/components/record-payment-modal";
import { getBillDetail } from "@/modules/billing/queries";
import type { BillStatus } from "@/types/database";

const BILL_STATUS_BADGE: Record<BillStatus, BadgeVariant> = {
  unpaid: "danger",
  partially_paid: "warning",
  paid: "success",
};

export default async function BillDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist", "patient"]);
  const { id } = await params;
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    notFound();
  }

  const patientId =
    user.role === "patient" ? await getPatientIdByUserId(user.id) : null;
  const bill = await getBillDetail({ billId, patientId });
  if (!bill) {
    notFound();
  }

  const remaining = Number(
    (Number(bill.total_amount) - Number(bill.paid_amount)).toFixed(2)
  );
  const canManage = user.role === "admin" || user.role === "receptionist";

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Invoice ${bill.bill_number}`}
        description={`${bill.patient_name} (${bill.patient_code}) · Issued ${formatDate(bill.created_at)}`}
        action={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {canManage && bill.status !== "paid" && remaining > 0 && (
              <RecordPaymentModal
                billId={bill.id}
                remainingBalance={remaining}
              />
            )}
            <PrintReceiptButton />
            <Link
              href="/dashboard/billing"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Billing
            </Link>
          </div>
        }
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Invoice Summary</CardTitle>
          <Badge variant={BILL_STATUS_BADGE[bill.status]} className="capitalize">
            {bill.status.replace("_", " ")}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-slate-500">Doctor</p>
              <p className="font-medium text-slate-900">
                {bill.doctor_name} ({bill.department_name})
              </p>
            </div>
            <div>
              <p className="text-slate-500">Appointment Date</p>
              <p className="font-medium text-slate-900">
                {formatDate(bill.appointment_date)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Remaining Balance</p>
              <p className="font-semibold text-slate-900">
                {formatCurrency(remaining)}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <dl className="space-y-2">
              <div className="flex justify-between">
                <dt className="text-slate-600">Consultation Fee</dt>
                <dd className="font-medium text-slate-900">
                  {formatCurrency(bill.consultation_fee)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Additional Charges</dt>
                <dd className="font-medium text-slate-900">
                  {formatCurrency(bill.additional_charges)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600">Discount</dt>
                <dd className="font-medium text-slate-900">
                  -{formatCurrency(bill.discount)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-semibold text-slate-900">
                <dt>Total Amount</dt>
                <dd>{formatCurrency(bill.total_amount)}</dd>
              </div>
              <div className="flex justify-between text-emerald-700">
                <dt>Paid Amount</dt>
                <dd className="font-medium">
                  {formatCurrency(bill.paid_amount)}
                </dd>
              </div>
            </dl>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          {bill.payments.length === 0 ? (
            <p className="text-sm text-slate-600">
              No payments recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Method</th>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Notes</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {bill.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2.5 text-slate-700">
                        {formatDate(p.paid_at)}
                      </td>
                      <td className="px-4 py-2.5 capitalize text-slate-700">
                        {p.payment_method.replace("_", " ")}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-600">
                        {p.reference_number ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">
                        {p.notes ?? "—"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-900">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
