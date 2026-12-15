import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, FilePlus2 } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDoctorIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { listAppointments } from "@/modules/appointments/queries";
import { getPatientClinicalHistory } from "@/modules/medical-records/queries";
import { PatientModal } from "@/modules/patients/components/patient-modal";
import { getPatientById } from "@/modules/patients/queries";
import type { AppointmentStatus } from "@/types/database";

const STATUS_BADGE: Record<AppointmentStatus, BadgeVariant> = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist", "doctor"]);
  const { id } = await params;
  const patientId = Number(id);
  if (!Number.isInteger(patientId) || patientId <= 0) {
    notFound();
  }

  const doctorId =
    user.role === "doctor" ? await getDoctorIdByUserId(user.id) : null;
  const patient = await getPatientById(patientId, doctorId);
  if (!patient) {
    notFound();
  }

  const canEdit = user.role === "admin" || user.role === "receptionist";
  const canViewClinical = user.role === "admin" || user.role === "doctor";

  const [{ appointments }, clinicalHistory] = await Promise.all([
    listAppointments({
      patientId: patient.id,
      doctorId,
      page: 1,
      pageSize: 20,
    }),
    canViewClinical
      ? getPatientClinicalHistory(patient.id)
      : Promise.resolve([]),
  ]);

  const nextConsultableApt =
    user.role === "doctor"
      ? appointments.find(
          (a) =>
            (a.status === "pending" || a.status === "confirmed") &&
            !a.medical_record_id
        )
      : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title={patient.full_name}
        description={`Patient Code: ${patient.patient_code}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {nextConsultableApt && (
              <Link
                href={`/dashboard/appointments/${nextConsultableApt.id}/consult`}
                className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white hover:bg-sky-800"
              >
                <FilePlus2 className="h-4 w-4" />
                Prescribe / Consult
              </Link>
            )}
            {canEdit && <PatientModal patient={patient} />}
            <Link
              href="/dashboard/patients"
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Back to Patients
            </Link>
          </div>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Demographics &amp; Contact</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{patient.phone}</p>
          </div>
          <div>
            <p className="text-slate-500">Email</p>
            <p className="font-medium text-slate-900">{patient.email ?? "—"}</p>
          </div>
          <div>
            <p className="text-slate-500">Date of Birth</p>
            <p className="font-medium text-slate-900">
              {formatDate(patient.date_of_birth)}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Gender</p>
            <p className="font-medium capitalize text-slate-900">
              {patient.gender ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Blood Group</p>
            {patient.blood_group ? (
              <Badge variant="info">{patient.blood_group}</Badge>
            ) : (
              <p className="font-medium text-slate-900">—</p>
            )}
          </div>
          <div>
            <p className="text-slate-500">Address</p>
            <p className="font-medium text-slate-900">
              {patient.address ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Emergency Contact</p>
            <p className="font-medium text-slate-900">
              {patient.emergency_contact_name ?? "—"}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Emergency Phone</p>
            <p className="font-medium text-slate-900">
              {patient.emergency_contact_phone ?? "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Appointments History */}
      <Card>
        <CardHeader>
          <CardTitle>Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          {appointments.length === 0 ? (
            <p className="text-sm text-slate-600">
              No appointments found for this patient.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Date &amp; Time</th>
                    <th className="px-4 py-2.5">Doctor</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {appointments.map((apt) => {
                    const isConsultable =
                      user.role === "doctor" &&
                      (apt.status === "pending" || apt.status === "confirmed") &&
                      !apt.medical_record_id;

                    return (
                      <tr key={apt.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-slate-900">
                            {formatDate(apt.appointment_date)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {apt.appointment_time.slice(0, 5)}
                          </p>
                        </td>
                        <td className="px-4 py-2.5">
                          <p className="font-medium text-slate-900">
                            {apt.doctor_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {apt.department_name}
                          </p>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {apt.reason ?? "—"}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={STATUS_BADGE[apt.status]}
                            className="capitalize"
                          >
                            {apt.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {isConsultable && (
                            <Link
                              href={`/dashboard/appointments/${apt.id}/consult`}
                              className="inline-flex items-center gap-1 rounded-md bg-sky-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-800"
                            >
                              <FilePlus2 className="h-3.5 w-3.5" />
                              Prescribe
                            </Link>
                          )}
                          {canViewClinical && apt.medical_record_id && (
                            <Link
                              href={`/dashboard/medical-records/${apt.medical_record_id}`}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View Prescription
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Clinical History & Prescriptions (Doctor & Admin only) */}
      {canViewClinical && (
        <Card>
          <CardHeader>
            <CardTitle>
              Prescription &amp; Medical History ({clinicalHistory.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {clinicalHistory.length === 0 ? (
              <p className="text-sm text-slate-600">
                No consultations or prescriptions recorded yet.
              </p>
            ) : (
              clinicalHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="space-y-3 rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {formatDate(rec.appointment_date)} — {rec.doctor_name} (
                        {rec.department_name})
                      </p>
                      <p className="text-xs text-slate-500">
                        Diagnosis: {rec.diagnosis}
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/medical-records/${rec.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Full Record
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                    <div>
                      <span className="font-medium text-slate-500">
                        Symptoms:{" "}
                      </span>
                      <span className="text-slate-800">{rec.symptoms}</span>
                    </div>
                    {rec.treatment_notes && (
                      <div>
                        <span className="font-medium text-slate-500">
                          Treatment Notes:{" "}
                        </span>
                        <span className="text-slate-800">
                          {rec.treatment_notes}
                        </span>
                      </div>
                    )}
                  </div>

                  {rec.prescription_id && (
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
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
