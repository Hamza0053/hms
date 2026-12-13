"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  createDepartmentAction,
  type DepartmentActionState,
} from "@/modules/departments/actions";

const initialState: DepartmentActionState = {};

export function DepartmentForm() {
  const [state, formAction, isPending] = useActionState(
    createDepartmentAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}
      {state?.success && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {state.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="dept-name"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Department Name
          </label>
          <input
            id="dept-name"
            name="name"
            type="text"
            required
            placeholder="Neurology"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label
            htmlFor="dept-description"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <input
            id="dept-description"
            name="description"
            type="text"
            placeholder="Brain and nervous system care"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <Button type="submit" disabled={isPending}>
        {isPending ? "Saving..." : "Add Department"}
      </Button>
    </form>
  );
}
