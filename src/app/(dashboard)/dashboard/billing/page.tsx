import Link from "next/link";
import { CreditCard, Eye } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getPatientIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatCurrency, formatDate } from "@/lib/utils";
import { GenerateBillModal } from "@/modules/billing/components/generate-bill-modal";
import {
  listBillableAppointments,
  listBills,
} from "@/modules/billing/queries";
import type { BillStatus } from "@/types/database";

const BILL_STATUS_BADGE: Record<BillStatus, BadgeVariant> = {
  unpaid: "danger",
  partially_paid: "warning",
  paid: "success",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; page?: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist", "patient"]);
  const params = await searchParams;
  const search = params.search ?? "";
  const status = params.status ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const pageSize = 10;

  const patientId =
    user.role === "patient" ? await getPatientIdByUserId(user.id) : null;
  const canManage = user.role === "admin" || user.role === "receptionist";

  const [{ bills, total }, billableAppointments] = await Promise.all([
    listBills({ search, status, patientId, page, pageSize }),
    canManage ? listBillableAppointments() : Promise.resolve([]),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const actionButton = canManage ? (
    <GenerateBillModal appointments={billableAppointments} />
  ) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Payments"
        description="Generate invoices, record payments, and view receipts."
        action={actionButton}
      />

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search by invoice #, patient name, or code..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              name="status"
              defaultValue={status}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-48"
            >
              <option value="">All Statuses</option>
              <option value="unpaid">Unpaid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="paid">Paid</option>
            </select>
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Filter
            </button>
          </form>
        </CardContent>
      </Card>

      {bills.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No bills found"
          description="Generated invoices and payment records will appear here."
          action={actionButton}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Invoice</th>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Total</th>
                  <th className="px-6 py-3">Paid</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {bills.map((bill) => (
                  <tr key={bill.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <p className="font-mono text-xs font-semibold text-slate-900">
                        {bill.bill_number}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatDate(bill.created_at)}
                      </p>
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {bill.patient_name}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {bill.patient_code}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      {bill.doctor_name}
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {formatCurrency(bill.total_amount)}
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      {formatCurrency(bill.paid_amount)}
                    </td>
                    <td className="px-6 py-3">
                      <Badge
                        variant={BILL_STATUS_BADGE[bill.status]}
                        className="capitalize"
                      >
                        {bill.status.replace("_", " ")}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Link
                        href={`/dashboard/billing/${bill.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {canManage ? "Manage / Receipt" : "View Receipt"}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 px-6 py-3 text-sm text-slate-600">
              <span>
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="flex gap-2">
                {page > 1 && (
                  <Link
                    href={`/dashboard/billing?page=${page - 1}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/dashboard/billing?page=${page + 1}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Next
                  </Link>
                )}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
