import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Eye, History } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDoctorIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { ConsultationForm } from "@/modules/medical-records/components/consultation-form";
import {
  getAppointmentForConsultation,
  getPatientClinicalHistory,
} from "@/modules/medical-records/queries";

export default async function ConsultAppointmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth(["doctor"]);
  const doctorId = await getDoctorIdByUserId(user.id);
  if (!doctorId) {
    notFound();
  }

  const { id } = await params;
  const appointmentId = Number(id);
  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    notFound();
  }

  const appointment = await getAppointmentForConsultation(
    appointmentId,
    doctorId
  );
  if (!appointment || appointment.status === "cancelled") {
    notFound();
  }

  if (appointment.medical_record_id) {
    redirect(`/dashboard/medical-records/${appointment.medical_record_id}`);
  }

  const priorHistory = await getPatientClinicalHistory(appointment.patient_id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Consultation — ${appointment.patient_name}`}
        description={`${appointment.patient_code} · ${formatDate(appointment.appointment_date)} at ${appointment.appointment_time.slice(0, 5)}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/dashboard/patients/${appointment.patient_id}`}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Patient Profile
            </Link>
            <Link
              href="/dashboard/appointments"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Appointments
            </Link>
          </div>
        }
      />

      {/* Patient Context */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Patient Summary</CardTitle>
          <Badge variant="info" className="capitalize">
            {appointment.status}
          </Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-slate-500">Gender</p>
            <p className="font-medium capitalize text-slate-900">
              {appointment.patient_gender ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Date of Birth</p>
            <p className="font-medium text-slate-900">
              {formatDate(appointment.patient_dob)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Blood Group</p>
            <p className="font-medium text-slate-900">
              {appointment.patient_blood_group ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Visit Reason</p>
            <p className="font-medium text-slate-900">
              {appointment.reason ?? "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Previous Prescription & Medical History (for 2nd+ visits) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <History className="h-4 w-4 text-sky-700" />
            <span>
              Previous Prescription History ({priorHistory.length})
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {priorHistory.length === 0 ? (
            <p className="text-sm text-slate-600">
              First visit — no previous consultations or prescriptions on file
              for this patient.
            </p>
          ) : (
            priorHistory.map((rec) => (
              <div
                key={rec.id}
                className="space-y-2.5 rounded-lg border border-slate-200 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {formatDate(rec.appointment_date)} — {rec.doctor_name} (
                      {rec.department_name})
                    </p>
                    <p className="text-xs text-slate-600">
                      Diagnosis: {rec.diagnosis}
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/medical-records/${rec.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Full Record
                  </Link>
                </div>

                {rec.prescription_id ? (
                  <div className="rounded-md bg-slate-50 p-3 text-xs">
                    <p className="mb-1.5 font-semibold text-slate-800">
                      Prescribed Medications
                      {rec.prescription_instructions
                        ? ` — ${rec.prescription_instructions}`
                        : ""}
                    </p>
                    {rec.items.length === 0 ? (
                      <p className="text-slate-500">No items listed.</p>
                    ) : (
                      <ul className="space-y-1 text-slate-700">
                        {rec.items.map((item) => (
                          <li key={item.id}>
                            <span className="font-medium">
                              {item.medication_name}
                            </span>{" "}
                            — {item.dosage}, {item.frequency}, {item.duration}
                            {item.notes ? ` (${item.notes})` : ""}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No prescription issued on this visit.
                  </p>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Consultation & Prescription Form */}
      <Card>
        <CardHeader>
          <CardTitle>Record Consultation &amp; Prescription</CardTitle>
        </CardHeader>
        <CardContent>
          <ConsultationForm lockedAppointmentId={appointment.id} />
        </CardContent>
      </Card>
    </div>
  );
}
