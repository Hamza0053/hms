import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getDoctorIdByUserId, requirePageAuth } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { updatePatientAction } from "@/modules/patients/actions";
import { PatientForm } from "@/modules/patients/components/patient-form";
import { getPatientById } from "@/modules/patients/queries";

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
  const boundUpdateAction = updatePatientAction.bind(null, patient.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title={patient.full_name}
        description={`Patient Code: ${patient.patient_code}`}
        action={
          <Link
            href="/dashboard/patients"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to Patients
          </Link>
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

      {canEdit && (
        <Card>
          <CardHeader>
            <CardTitle>Update Patient Information</CardTitle>
          </CardHeader>
          <CardContent>
            <PatientForm
              action={boundUpdateAction}
              defaultValues={patient}
              submitLabel="Save Changes"
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
