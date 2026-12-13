"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import {
  createAppointmentAction,
  type AppointmentActionState,
} from "@/modules/appointments/actions";
import type {
  DoctorOption,
  PatientOption,
} from "@/modules/appointments/queries";

const initialState: AppointmentActionState = {};

export function BookAppointmentForm({
  doctors,
  patients,
  showPatientSelect,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  doctors: DoctorOption[];
  patients: PatientOption[];
  showPatientSelect: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [state, formAction, isPending] = useActionState(
    createAppointmentAction,
    initialState
  );

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  useEffect(() => {
    if (state?.success) {
      onSuccess?.();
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
        {showPatientSelect && (
          <div className="sm:col-span-2">
            <label
              htmlFor="patientId"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Patient
            </label>
            <select
              id="patientId"
              name="patientId"
              required
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select patient</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.patient_code})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="sm:col-span-2">
          <label
            htmlFor="doctorId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Doctor
          </label>
          <select
            id="doctorId"
            name="doctorId"
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select doctor</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.full_name} — {d.department_name} (
                {formatCurrency(d.consultation_fee)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="appointmentDate"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Date
          </label>
          <input
            id="appointmentDate"
            name="appointmentDate"
            type="date"
            min={today}
            defaultValue={today}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="appointmentTime"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Time
          </label>
          <input
            id="appointmentTime"
            name="appointmentTime"
            type="time"
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="reason"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Reason for Visit
        </label>
        <input
          id="reason"
          name="reason"
          type="text"
          placeholder="General checkup, fever, follow-up..."
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Booking..." : "Book Appointment"}
        </Button>
      </div>
    </form>
  );
}
