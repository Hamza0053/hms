import Link from "next/link";
import { Eye, Stethoscope } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import { listDepartments } from "@/modules/auth/queries";
import { EditDoctorModal } from "@/modules/doctors/components/edit-doctor-modal";
import { listDoctors } from "@/modules/doctors/queries";

export default async function DoctorsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; departmentId?: string; page?: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist"]);
  const params = await searchParams;
  const search = params.search ?? "";
  const departmentId = params.departmentId
    ? Number(params.departmentId)
    : undefined;
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const pageSize = 10;

  const [{ doctors, total }, departments] = await Promise.all([
    listDoctors({ search, departmentId, page, pageSize }),
    listDepartments(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doctors"
        description="View doctor directory, schedules, and consultation fees."
        action={
          user.role === "admin" ? (
            <Link
              href="/dashboard/users"
              className="inline-flex rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
            >
              + Add Doctor Account
            </Link>
          ) : undefined
        }
      />

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search by doctor name or specialization..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              name="departmentId"
              defaultValue={departmentId ? String(departmentId) : ""}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-56"
            >
              <option value="">All Departments</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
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

      {doctors.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="No doctors found"
          description="Try adjusting your search filters or add a doctor from Users & Staff."
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Department</th>
                  <th className="px-6 py-3">Schedule</th>
                  <th className="px-6 py-3">Fee</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {doctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {doc.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {doc.specialization} · {doc.qualification}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-slate-700">
                      {doc.department_name}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      <p>{doc.available_days}</p>
                      <p className="text-xs text-slate-500">
                        {doc.start_time.slice(0, 5)} –{" "}
                        {doc.end_time.slice(0, 5)}
                      </p>
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {formatCurrency(doc.consultation_fee)}
                    </td>
                    <td className="px-6 py-3">
                      <Badge variant={doc.is_active ? "success" : "default"}>
                        {doc.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/dashboard/doctors/${doc.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        {user.role === "admin" && (
                          <EditDoctorModal
                            doctor={doc}
                            departments={departments}
                          />
                        )}
                      </div>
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
                    href={`/dashboard/doctors?page=${page - 1}&search=${encodeURIComponent(search)}&departmentId=${departmentId ?? ""}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/dashboard/doctors?page=${page + 1}&search=${encodeURIComponent(search)}&departmentId=${departmentId ?? ""}`}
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
