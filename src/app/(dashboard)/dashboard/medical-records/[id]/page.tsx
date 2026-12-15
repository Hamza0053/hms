import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { PrintButton } from "@/components/shared/print-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  getDoctorIdByUserId,
  getPatientIdByUserId,
  requirePageAuth,
} from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { getMedicalRecordDetail } from "@/modules/medical-records/queries";

export default async function MedicalRecordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth(["admin", "doctor", "patient"]);
  const { id } = await params;
  const recordId = Number(id);
  if (!Number.isInteger(recordId) || recordId <= 0) {
    notFound();
  }

  const doctorId =
    user.role === "doctor" ? await getDoctorIdByUserId(user.id) : null;
  const patientId =
    user.role === "patient" ? await getPatientIdByUserId(user.id) : null;

  const record = await getMedicalRecordDetail({
    recordId,
    doctorId,
    patientId,
  });

  if (!record) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Consultation Record #${record.id}`}
        description={`${record.patient_name} (${record.patient_code}) · ${formatDate(record.appointment_date)}`}
        action={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <PrintButton label="Print Prescription" />
            {user.role !== "patient" && (
              <Link
                href={`/dashboard/patients/${record.patient_id}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                View Patient
              </Link>
            )}
            <Link
              href="/dashboard/medical-records"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Records
            </Link>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Clinical Notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-slate-500">Patient</p>
              <p className="font-medium text-slate-900">
                {record.patient_name} ({record.patient_code})
              </p>
              <p className="text-xs capitalize text-slate-500">
                {record.patient_gender ?? "—"} · DOB:{" "}
                {formatDate(record.patient_dob)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Doctor</p>
              <p className="font-medium text-slate-900">{record.doctor_name}</p>
              <p className="text-xs text-slate-500">
                {record.doctor_specialization} ({record.doctor_qualification}) ·{" "}
                {record.department_name}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Appointment</p>
              <p className="font-medium text-slate-900">
                {formatDate(record.appointment_date)}{" "}
                {record.appointment_time.slice(0, 5)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Follow-up Date</p>
              <p className="font-medium text-slate-900">
                {formatDate(record.follow_up_date)}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <p className="text-slate-500">Symptoms</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-900">
              {record.symptoms}
            </p>
          </div>

          <div>
            <p className="text-slate-500">Diagnosis</p>
            <p className="mt-1 whitespace-pre-wrap font-medium text-slate-900">
              {record.diagnosis}
            </p>
          </div>

          {record.treatment_notes && (
            <div>
              <p className="text-slate-500">Treatment Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-slate-900">
                {record.treatment_notes}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prescription</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!record.prescription_id ? (
            <p className="text-sm text-slate-600">
              No prescription was issued for this consultation.
            </p>
          ) : (
            <>
              {record.prescription_instructions && (
                <p className="text-sm text-slate-700">
                  <span className="font-medium">Instructions:</span>{" "}
                  {record.prescription_instructions}
                </p>
              )}

              {record.items.length === 0 ? (
                <p className="text-sm text-slate-600">No medications listed.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                      <tr>
                        <th className="px-4 py-2.5">Medication</th>
                        <th className="px-4 py-2.5">Dosage</th>
                        <th className="px-4 py-2.5">Frequency</th>
                        <th className="px-4 py-2.5">Duration</th>
                        <th className="px-4 py-2.5">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {record.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-2.5 font-medium text-slate-900">
                            {item.medication_name}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">
                            {item.dosage}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">
                            {item.frequency}
                          </td>
                          <td className="px-4 py-2.5 text-slate-700">
                            {item.duration}
                          </td>
                          <td className="px-4 py-2.5 text-slate-600">
                            {item.notes ?? "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
