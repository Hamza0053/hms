import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPatientIdByUserId, requirePageAuth } from "@/lib/rbac";
import { updateOwnProfileAction } from "@/modules/patients/actions";
import { PatientForm } from "@/modules/patients/components/patient-form";
import { getPatientById } from "@/modules/patients/queries";

export default async function PatientProfilePage() {
  const user = await requirePageAuth(["patient"]);
  const patientId = await getPatientIdByUserId(user.id);
  if (!patientId) {
    notFound();
  }

  const patient = await getPatientById(patientId);
  if (!patient) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description={`Patient Code: ${patient.patient_code}`}
      />

      <Card>
        <CardHeader>
          <CardTitle>Personal &amp; Emergency Information</CardTitle>
        </CardHeader>
        <CardContent>
          <PatientForm
            action={updateOwnProfileAction}
            defaultValues={patient}
            submitLabel="Update Profile"
          />
        </CardContent>
      </Card>
    </div>
  );
}
