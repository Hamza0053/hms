import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  getDoctorIdByUserId,
  getPatientIdByUserId,
  requirePageAuth,
} from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { AppointmentRowActions } from "@/modules/appointments/components/appointment-row-actions";
import { BookAppointmentModal } from "@/modules/appointments/components/book-appointment-modal";
import {
  listActiveDoctorOptions,
  listAppointments,
  listPatientOptions,
} from "@/modules/appointments/queries";
import type { AppointmentStatus } from "@/types/database";

const STATUS_BADGE: Record<AppointmentStatus, BadgeVariant> = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    search?: string;
    status?: string;
    date?: string;
    page?: string;
  }>;
}) {
  const user = await requirePageAuth([
    "admin",
    "receptionist",
    "doctor",
    "patient",
  ]);
  const params = await searchParams;
  const search = params.search ?? "";
  const status = params.status ?? "";
  const date = params.date ?? "";
  const page = Math.max(1, Number(params.page ?? "1") || 1);
  const pageSize = 10;

  const doctorId =
    user.role === "doctor" ? await getDoctorIdByUserId(user.id) : null;
  const patientId =
    user.role === "patient" ? await getPatientIdByUserId(user.id) : null;

  const canBook =
    user.role === "admin" ||
    user.role === "receptionist" ||
    user.role === "patient";
  const showPatientSelect =
    user.role === "admin" || user.role === "receptionist";

  const [{ appointments, total }, doctors, patients] = await Promise.all([
    listAppointments({
      search,
      status,
      date,
      doctorId,
      patientId,
      page,
      pageSize,
    }),
    canBook ? listActiveDoctorOptions() : Promise.resolve([]),
    showPatientSelect ? listPatientOptions() : Promise.resolve([]),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const bookActionButton = canBook ? (
    <BookAppointmentModal
      doctors={doctors}
      patients={patients}
      showPatientSelect={showPatientSelect}
    />
  ) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        description="Book, confirm, reschedule, and track patient consultations."
        action={bookActionButton}
      />

      <Card>
        <CardContent className="p-4">
          <form method="GET" className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search patient, code, or doctor..."
              className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              name="status"
              defaultValue={status}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm sm:w-44"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <input
              type="date"
              name="date"
              defaultValue={date}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Filter
            </button>
          </form>
        </CardContent>
      </Card>

      {appointments.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No appointments found"
          description="Try adjusting your filters or book a new appointment."
          action={bookActionButton}
        />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-600">
                <tr>
                  <th className="px-6 py-3">Date &amp; Time</th>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Reason</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {appointments.map((apt) => (
                  <tr key={apt.id} className="hover:bg-slate-50">
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {formatDate(apt.appointment_date)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.appointment_time.slice(0, 5)}
                      </p>
                    </td>
                    <td className="px-6 py-3">
                      {user.role === "patient" ? (
                        <p className="font-medium text-slate-900">
                          {apt.patient_name}
                        </p>
                      ) : (
                        <Link
                          href={`/dashboard/patients/${apt.patient_id}`}
                          className="font-medium text-sky-700 hover:underline"
                        >
                          {apt.patient_name}
                        </Link>
                      )}
                      <p className="font-mono text-xs text-slate-500">
                        {apt.patient_code}
                      </p>
                    </td>
                    <td className="px-6 py-3">
                      <p className="font-medium text-slate-900">
                        {apt.doctor_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {apt.department_name}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-slate-600">
                      {apt.reason ?? "—"}
                    </td>
                    <td className="px-6 py-3">
                      <Badge
                        variant={STATUS_BADGE[apt.status]}
                        className="capitalize"
                      >
                        {apt.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-3 text-right">
                      <AppointmentRowActions
                        appointmentId={apt.id}
                        appointmentDate={apt.appointment_date}
                        appointmentTime={apt.appointment_time}
                        status={apt.status}
                        role={user.role}
                        medicalRecordId={apt.medical_record_id}
                      />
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
                    href={`/dashboard/appointments?page=${page - 1}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&date=${encodeURIComponent(date)}`}
                    className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50"
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/dashboard/appointments?page=${page + 1}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&date=${encodeURIComponent(date)}`}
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
