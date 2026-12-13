"use client";

import { useState, useTransition } from "react";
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
}: {
  appointmentId: number;
  appointmentDate: Date;
  appointmentTime: string;
  status: AppointmentStatus;
  role: UserRole;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (status === "completed" || status === "cancelled") {
    return <span className="text-xs text-slate-400">No actions</span>;
  }

  function runStatus(next: AppointmentStatus) {
    setError(null);
    startTransition(async () => {
      const res = await updateAppointmentStatusAction(appointmentId, next);
      if (res.error) setError(res.error);
    });
  }

  const canConfirm =
    (role === "admin" || role === "receptionist" || role === "doctor") &&
    status === "pending";
  const canComplete =
    (role === "admin" || role === "doctor") && status === "confirmed";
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
            variant="primary"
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
