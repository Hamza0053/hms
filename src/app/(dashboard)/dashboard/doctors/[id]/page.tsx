import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePageAuth } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import { listDepartments } from "@/modules/auth/queries";
import { EditDoctorForm } from "@/modules/doctors/components/edit-doctor-form";
import { getDoctorById } from "@/modules/doctors/queries";

export default async function DoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageAuth(["admin", "receptionist"]);
  const { id } = await params;
  const doctorId = Number(id);
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    notFound();
  }

  const [doctor, departments] = await Promise.all([
    getDoctorById(doctorId),
    listDepartments(),
  ]);

  if (!doctor) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={doctor.full_name}
        description={`${doctor.specialization} · ${doctor.department_name}`}
        action={
          <Link
            href="/dashboard/doctors"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Back to Doctors
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Doctor Overview</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Email</p>
            <p className="font-medium text-slate-900">{doctor.email}</p>
          </div>
          <div>
            <p className="text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{doctor.phone ?? "—"}</p>
          </div>
          <div>
            <p className="text-slate-500">Status</p>
            <Badge variant={doctor.is_active ? "success" : "default"}>
              {doctor.is_active ? "Active" : "Inactive"}
            </Badge>
          </div>
          <div>
            <p className="text-slate-500">Qualification</p>
            <p className="font-medium text-slate-900">{doctor.qualification}</p>
          </div>
          <div>
            <p className="text-slate-500">Schedule</p>
            <p className="font-medium text-slate-900">
              {doctor.available_days} ({doctor.start_time.slice(0, 5)} –{" "}
              {doctor.end_time.slice(0, 5)})
            </p>
          </div>
          <div>
            <p className="text-slate-500">Consultation Fee</p>
            <p className="font-medium text-slate-900">
              {formatCurrency(doctor.consultation_fee)}
            </p>
          </div>
        </CardContent>
      </Card>

      {user.role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle>Edit Profile &amp; Schedule</CardTitle>
          </CardHeader>
          <CardContent>
            <EditDoctorForm doctor={doctor} departments={departments} />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
