"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  generateBillAction,
  type BillingActionState,
} from "@/modules/billing/actions";
import type { BillableAppointmentOption } from "@/modules/billing/queries";

const initialState: BillingActionState = {};

export function GenerateBillForm({
  appointments,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  appointments: BillableAppointmentOption[];
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [state, formAction, isPending] = useActionState(
    generateBillAction,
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

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label
            htmlFor="appointmentId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Appointment
          </label>
          <select
            id="appointmentId"
            name="appointmentId"
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select billable appointment</option>
            {appointments.map((apt) => (
              <option key={apt.appointment_id} value={apt.appointment_id}>
                {formatDate(apt.appointment_date)} — {apt.patient_name} (
                {apt.patient_code}) · {apt.doctor_name} (
                {formatCurrency(apt.consultation_fee)})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="additionalCharges"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Additional Charges (PKR)
          </label>
          <input
            id="additionalCharges"
            name="additionalCharges"
            type="number"
            min="0"
            step="0.01"
            defaultValue="0"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="discount"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Discount (PKR)
          </label>
          <input
            id="discount"
            name="discount"
            type="number"
            min="0"
            step="0.01"
            defaultValue="0"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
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
          {isPending ? "Generating..." : "Generate Bill"}
        </Button>
      </div>
    </form>
  );
}
