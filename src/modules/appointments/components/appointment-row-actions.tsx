"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Eye, FilePlus2 } from "lucide-react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Button } from "@/components/ui/button";
import { updateAppointmentStatusAction } from "@/modules/appointments/actions";
import { RescheduleAppointmentModal } from "@/modules/appointments/components/reschedule-appointment-modal";
import type { AppointmentStatus, UserRole } from "@/types/database";

export function AppointmentRowActions({
  appointmentId,
  appointmentDate,
  appointmentTime,
  status,
  role,
  medicalRecordId,
}: {
  appointmentId: number;
  appointmentDate: Date;
  appointmentTime: string;
  status: AppointmentStatus;
  role: UserRole;
  medicalRecordId?: number | null;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const canViewRecord = role !== "receptionist" && Boolean(medicalRecordId);

  if (status === "completed" || status === "cancelled") {
    return canViewRecord ? (
      <Link
        href={`/dashboard/medical-records/${medicalRecordId}`}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        <Eye className="h-3.5 w-3.5" />
        View Prescription
      </Link>
    ) : (
      <span className="text-xs text-slate-400">No actions</span>
    );
  }

  function runStatus(next: AppointmentStatus) {
    setError(null);
    startTransition(async () => {
      const res = await updateAppointmentStatusAction(appointmentId, next);
      if (res.error) setError(res.error);
    });
  }

  // Doctors only consult/prescribe; Admin & Receptionist manage confirmation/rescheduling
  if (role === "doctor") {
    if (medicalRecordId) {
      return (
        <Link
          href={`/dashboard/medical-records/${medicalRecordId}`}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" />
          View Prescription
        </Link>
      );
    }

    return (
      <Link
        href={`/dashboard/appointments/${appointmentId}/consult`}
        className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
      >
        <FilePlus2 className="h-3.5 w-3.5" />
        Prescribe
      </Link>
    );
  }

  const canConfirm =
    (role === "admin" || role === "receptionist") && status === "pending";
  const canComplete = role === "admin" && status === "confirmed";
  const canReschedule = role === "admin" || role === "receptionist";

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {canConfirm && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => runStatus("confirmed")}
          >
            Confirm
          </Button>
        )}
        {canComplete && (
          <Button
            size="sm"
            variant="outline"
            disabled={isPending}
            onClick={() => runStatus("completed")}
          >
            Complete
          </Button>
        )}
        {canReschedule && (
          <RescheduleAppointmentModal
            appointmentId={appointmentId}
            appointmentDate={appointmentDate}
            appointmentTime={appointmentTime}
          />
        )}
        <ConfirmDialog
          triggerLabel="Cancel"
          title="Cancel Appointment?"
          description="This will free up the doctor's time slot."
          confirmLabel="Cancel Appointment"
          variant="danger"
          disabled={isPending}
          onConfirm={async () => {
            const res = await updateAppointmentStatusAction(
              appointmentId,
              "cancelled"
            );
            if (res.error) setError(res.error);
          }}
        />
      </div>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
