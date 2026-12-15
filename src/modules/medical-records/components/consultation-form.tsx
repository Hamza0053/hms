"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import {
  createConsultationAction,
  type ConsultationActionState,
} from "@/modules/medical-records/actions";
import type { PendingConsultationOption } from "@/modules/medical-records/queries";

interface MedicationDraft {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
  notes: string;
}

const emptyItem: MedicationDraft = {
  medicationName: "",
  dosage: "",
  frequency: "",
  duration: "",
  notes: "",
};

const initialState: ConsultationActionState = {};

export function ConsultationForm({
  appointments = [],
  defaultAppointmentId,
  lockedAppointmentId,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  appointments?: PendingConsultationOption[];
  defaultAppointmentId?: number;
  lockedAppointmentId?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const router = useRouter();
  const [items, setItems] = useState<MedicationDraft[]>([]);
  const [state, formAction, isPending] = useActionState(
    createConsultationAction,
    initialState
  );

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  useEffect(() => {
    if (state?.success) {
      if (onSuccess) {
        onSuccess();
      } else if (state.medicalRecordId) {
        router.push(`/dashboard/medical-records/${state.medicalRecordId}`);
      }
    }
  }, [state?.success, state?.medicalRecordId, onSuccess, router]);

  function addItem() {
    setItems((prev) => [...prev, { ...emptyItem }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function updateItem(
    index: number,
    field: keyof MedicationDraft,
    value: string
  ) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  }

  const filledItems = items.filter(
    (it) =>
      it.medicationName.trim() !== "" ||
      it.dosage.trim() !== "" ||
      it.frequency.trim() !== "" ||
      it.duration.trim() !== ""
  );

  return (
    <form action={formAction} className="space-y-5">
      <input
        type="hidden"
        name="itemsJson"
        value={JSON.stringify(filledItems)}
      />

      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}

      {lockedAppointmentId ? (
        <input type="hidden" name="appointmentId" value={lockedAppointmentId} />
      ) : (
        <div>
          <label
            htmlFor="appointmentId"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Appointment
          </label>
          <select
            id="appointmentId"
            name="appointmentId"
            defaultValue={defaultAppointmentId ? String(defaultAppointmentId) : ""}
            required
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">Select an appointment to complete</option>
            {appointments.map((apt) => (
              <option key={apt.appointment_id} value={apt.appointment_id}>
                {formatDate(apt.appointment_date)}{" "}
                {apt.appointment_time.slice(0, 5)} — {apt.patient_name} (
                {apt.patient_code})
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="symptoms"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Symptoms
          </label>
          <textarea
            id="symptoms"
            name="symptoms"
            rows={3}
            required
            placeholder="Fever, headache, fatigue..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="diagnosis"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Diagnosis
          </label>
          <textarea
            id="diagnosis"
            name="diagnosis"
            rows={3}
            required
            placeholder="Viral upper respiratory infection..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label
            htmlFor="treatmentNotes"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Treatment Notes
          </label>
          <input
            id="treatmentNotes"
            name="treatmentNotes"
            type="text"
            placeholder="Rest, hydration, monitor temperature..."
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="followUpDate"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Follow-up Date
          </label>
          <input
            id="followUpDate"
            name="followUpDate"
            type="date"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Prescription (Optional)
            </h3>
            <p className="text-xs text-slate-500">
              Add prescribed medications and general instructions.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus className="h-4 w-4" />
            Add Medication
          </Button>
        </div>

        <div>
          <label
            htmlFor="prescriptionInstructions"
            className="mb-1 block text-xs font-medium text-slate-700"
          >
            General Prescription Instructions
          </label>
          <input
            id="prescriptionInstructions"
            name="prescriptionInstructions"
            type="text"
            placeholder="Take after meals..."
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        {items.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-white p-3 sm:grid-cols-12"
          >
            <input
              type="text"
              placeholder="Medication"
              value={item.medicationName}
              onChange={(e) =>
                updateItem(idx, "medicationName", e.target.value)
              }
              required
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-3"
            />
            <input
              type="text"
              placeholder="Dosage (500mg)"
              value={item.dosage}
              onChange={(e) => updateItem(idx, "dosage", e.target.value)}
              required
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Frequency (1-0-1)"
              value={item.frequency}
              onChange={(e) => updateItem(idx, "frequency", e.target.value)}
              required
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Duration (5 days)"
              value={item.duration}
              onChange={(e) => updateItem(idx, "duration", e.target.value)}
              required
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-2"
            />
            <input
              type="text"
              placeholder="Notes"
              value={item.notes}
              onChange={(e) => updateItem(idx, "notes", e.target.value)}
              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-sm sm:col-span-2"
            />
            <div className="flex items-center justify-end sm:col-span-1">
              <button
                type="button"
                aria-label="Remove medication"
                onClick={() => removeItem(idx)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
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
          {isPending ? "Saving..." : "Save Consultation & Complete"}
        </Button>
      </div>
    </form>
  );
}
