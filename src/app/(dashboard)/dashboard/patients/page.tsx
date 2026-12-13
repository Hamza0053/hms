import Link from "next/link";
import { Eye, Users } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { getDoctorIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { PatientModal } from "@/modules/patients/components/patient-modal";
import { listPatients } from "@/modules/patients/queries";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; gender?: string; page?: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist", "doctor"]);
  const params = await searchParams;
  const search = params.search ?? "";
  const gender = params.gender ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const pageSize = 10;

  const doctorId =
    user.role === "doctor" ? await getDoctorIdByUserId(user.id) : null;

  const { patients, total } = await listPatients({
    search,
    gender,
    doctorId,
    page,
    pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const canManage = user.role === "admin" || user.role === "receptionist";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        description={
          user.role === "doctor"
            ? "Patients assigned to your appointments."
            : "Register and manage patient records."
        }
        action={canManage ? <PatientModal /> : undefined}
      />

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search by name, patient code, or phone..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              name="gender"
              defaultValue={gender}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-44"
            >
              <option value="">All Genders</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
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

      {patients.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients found"
          description="Try adjusting your search criteria or add a new patient."
          action={canManage ? <PatientModal /> : undefined}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Code</th>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3">Gender</th>
                  <th className="px-6 py-3">Blood Group</th>
                  <th className="px-6 py-3">Registered</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {patients.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 font-mono text-xs font-medium text-slate-700">
                      {p.patient_code}
                    </td>
                    <td className="px-6 py-3 font-medium text-slate-900">
                      {p.full_name}
                    </td>
                    <td className="px-6 py-3 text-slate-600">{p.phone}</td>
                    <td className="px-6 py-3 capitalize text-slate-600">
                      {p.gender ?? "—"}
                    </td>
                    <td className="px-6 py-3">
                      {p.blood_group ? (
                        <Badge variant="info">{p.blood_group}</Badge>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {formatDate(p.created_at)}
                    </td>
                    <td className="px-6 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/dashboard/patients/${p.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </Link>
                        {canManage && <PatientModal patient={p} />}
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
                    href={`/dashboard/patients?page=${page - 1}&search=${encodeURIComponent(search)}&gender=${encodeURIComponent(gender)}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/dashboard/patients?page=${page + 1}&search=${encodeURIComponent(search)}&gender=${encodeURIComponent(gender)}`}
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
