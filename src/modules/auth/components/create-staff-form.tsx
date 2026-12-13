"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  createStaffUserAction,
  type ActionResult,
} from "@/modules/auth/actions";

interface DepartmentOption {
  id: number;
  name: string;
}

const initialState: ActionResult = {};

export function CreateStaffForm({
  departments,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  departments: DepartmentOption[];
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [role, setRole] = useState<"admin" | "receptionist" | "doctor">(
    "receptionist"
  );
  const [state, formAction, isPending] = useActionState(
    createStaffUserAction,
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
        <div>
          <label
            htmlFor="fullName"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="email"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="phone"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Phone
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Initial Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="role"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Role
          </label>
          <select
            id="role"
            name="role"
            value={role}
            onChange={(e) =>
              setRole(e.target.value as "admin" | "receptionist" | "doctor")
            }
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="receptionist">Receptionist</option>
            <option value="doctor">Doctor</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {role === "doctor" && (
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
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
              required
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select department</option>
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
              placeholder="Cardiologist"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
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
              placeholder="MBBS, FCPS"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label
              htmlFor="consultationFee"
              className="mb-1 block text-sm font-medium text-slate-700"
            >
              Consultation Fee
            </label>
            <input
              id="consultationFee"
              name="consultationFee"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="1500"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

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
          {isPending ? "Saving..." : "Create Staff User"}
        </Button>
      </div>
    </form>
  );
}
