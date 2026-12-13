"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  rescheduleAppointmentAction,
  type AppointmentActionState,
} from "@/modules/appointments/actions";

const initialState: AppointmentActionState = {};

function RescheduleForm({
  appointmentId,
  defaultDate,
  defaultTime,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  appointmentId: number;
  defaultDate: string;
  defaultTime: string;
  onSuccess: () => void;
  onCancel: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const boundAction = rescheduleAppointmentAction.bind(null, appointmentId);
  const [state, formAction, isPending] = useActionState(
    boundAction,
    initialState
  );

  useEffect(() => {
    onPendingChange(isPending);
  }, [isPending, onPendingChange]);

  useEffect(() => {
    if (state?.success) {
      onSuccess();
    }
  }, [state?.success, onSuccess]);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="reschedule-date"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            New Date
          </label>
          <input
            id="reschedule-date"
            name="appointmentDate"
            type="date"
            min={today}
            defaultValue={defaultDate}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="reschedule-time"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            New Time
          </label>
          <input
            id="reschedule-time"
            name="appointmentTime"
            type="time"
            defaultValue={defaultTime}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving..." : "Save Schedule"}
        </Button>
      </div>
    </form>
  );
}

export function RescheduleAppointmentModal({
  appointmentId,
  appointmentDate,
  appointmentTime,
}: {
  appointmentId: number;
  appointmentDate: Date;
  appointmentTime: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  const dateStr = new Date(appointmentDate).toISOString().slice(0, 10);
  const timeStr = appointmentTime.slice(0, 5);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <CalendarClock className="h-3.5 w-3.5" />
        Reschedule
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Reschedule Appointment"
        description="Choose a new date and time for this appointment."
        preventClose={isPending}
        size="md"
      >
        <RescheduleForm
          appointmentId={appointmentId}
          defaultDate={dateStr}
          defaultTime={timeStr}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
