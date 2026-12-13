import {
  CalendarDays,
  CreditCard,
  TrendingUp,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import { ReportsCharts } from "@/modules/reports/components/reports-charts";
import { getReportsData } from "@/modules/reports/queries";

export default async function ReportsPage() {
  await requirePageAuth(["admin"]);
  const { summary, byStatus, byDepartment, monthlyRevenue } =
    await getReportsData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Hospital operational and financial summary."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Revenue Collected"
          value={formatCurrency(summary.totalRevenueCollected)}
          icon={TrendingUp}
        />
        <StatCard
          title="Outstanding Balance"
          value={formatCurrency(summary.totalOutstanding)}
          icon={CreditCard}
        />
        <StatCard
          title="Total Appointments"
          value={summary.totalAppointments}
          icon={CalendarDays}
        />
        <StatCard
          title="Registered Patients"
          value={summary.totalPatients}
          icon={Users}
        />
      </div>

      <ReportsCharts
        byStatus={byStatus}
        byDepartment={byDepartment}
        monthlyRevenue={monthlyRevenue}
      />

      <Card>
        <CardHeader>
          <CardTitle>Department Breakdown</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Appointments</th>
                <th className="px-6 py-3 text-right">Revenue Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {byDepartment.map((row) => (
                <tr key={row.department} className="hover:bg-slate-50">
                  <td className="px-6 py-3 font-medium text-slate-900">
                    {row.department}
                  </td>
                  <td className="px-6 py-3 text-slate-700">
                    {row.appointments}
                  </td>
                  <td className="px-6 py-3 text-right font-medium text-slate-900">
                    {formatCurrency(row.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
