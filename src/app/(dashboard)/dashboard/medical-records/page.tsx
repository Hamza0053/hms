import Link from "next/link";
import { Eye, FileText } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getDoctorIdByUserId,
  getPatientIdByUserId,
  requirePageAuth,
} from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { ConsultationModal } from "@/modules/medical-records/components/consultation-modal";
import {
  listConsultableAppointmentsForDoctor,
  listMedicalRecords,
} from "@/modules/medical-records/queries";

export default async function MedicalRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; page?: string }>;
}) {
  const user = await requirePageAuth(["admin", "doctor", "patient"]);
  const params = await searchParams;
  const search = params.search ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const pageSize = 10;

  const doctorId =
    user.role === "doctor" ? await getDoctorIdByUserId(user.id) : null;
  const patientId =
    user.role === "patient" ? await getPatientIdByUserId(user.id) : null;

  const [{ records, total }, consultable] = await Promise.all([
    listMedicalRecords({ search, doctorId, patientId, page, pageSize }),
    user.role === "doctor" && doctorId
      ? listConsultableAppointmentsForDoctor(doctorId)
      : Promise.resolve([]),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const actionButton =
    user.role === "doctor" ? (
      <ConsultationModal appointments={consultable} />
    ) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Records & Prescriptions"
        description="View clinical consultations, diagnoses, and prescriptions."
        action={actionButton}
      />

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search by patient, doctor, or diagnosis..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Search
            </button>
          </form>
        </CardContent>
      </Card>

      {records.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No medical records found"
          description="Consultation records and prescriptions will appear here."
          action={actionButton}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Diagnosis</th>
                  <th className="px-6 py-3">Prescription</th>
                  <th className="px-6 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3 text-slate-700">
                      {formatDate(rec.appointment_date)}
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {rec.patient_name}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {rec.patient_code}
                      </p>
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {rec.doctor_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {rec.department_name}
                      </p>
                    </td>
                    <td className="max-w-xs truncate px-6 py-3 text-slate-700">
                      {rec.diagnosis}
                    </td>
                    <td className="px-6 py-3">
                      <Badge
                        variant={rec.has_prescription ? "success" : "default"}
                      >
                        {rec.has_prescription ? "Included" : "None"}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <Link
                        href={`/dashboard/medical-records/${rec.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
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
                    href={`/dashboard/medical-records?page=${page - 1}&search=${encodeURIComponent(search)}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/dashboard/medical-records?page=${page + 1}&search=${encodeURIComponent(search)}`}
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
