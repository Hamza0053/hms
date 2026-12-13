"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  updateDoctorAction,
  type DoctorActionState,
} from "@/modules/doctors/actions";
import type { DoctorListItem } from "@/modules/doctors/queries";

const initialState: DoctorActionState = {};

export function EditDoctorForm({
  doctor,
  departments,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  doctor: DoctorListItem;
  departments: { id: number; name: string }[];
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const boundAction = updateDoctorAction.bind(null, doctor.id);
  const [state, formAction, isPending] = useActionState(
    boundAction,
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
      {state?.success && !onSuccess && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="departmentId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Department
          </label>
          <select
            id="departmentId"
            name="departmentId"
            defaultValue={doctor.department_id}
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="specialization"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Specialization
          </label>
          <input
            id="specialization"
            name="specialization"
            type="text"
            required
            defaultValue={doctor.specialization}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="qualification"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Qualification
          </label>
          <input
            id="qualification"
            name="qualification"
            type="text"
            required
            defaultValue={doctor.qualification}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="consultationFee"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Consultation Fee (PKR)
          </label>
          <input
            id="consultationFee"
            name="consultationFee"
            type="number"
            min="0"
            step="0.01"
            required
            defaultValue={doctor.consultation_fee}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="availableDays"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Available Days
          </label>
          <input
            id="availableDays"
            name="availableDays"
            type="text"
            required
            defaultValue={doctor.available_days}
            placeholder="Mon-Fri"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="startTime"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Start Time
            </label>
            <input
              id="startTime"
              name="startTime"
              type="time"
              required
              defaultValue={doctor.start_time.slice(0, 5)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="endTime"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              End Time
            </label>
            <input
              id="endTime"
              name="endTime"
              type="time"
              required
              defaultValue={doctor.end_time.slice(0, 5)}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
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
          {isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
