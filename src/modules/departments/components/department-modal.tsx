"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  createDepartmentAction,
  updateDepartmentAction,
  type DepartmentActionState,
} from "@/modules/departments/actions";

const initialState: DepartmentActionState = {};

interface DepartmentModalProps {
  department?: {
    id: number;
    name: string;
    description: string | null;
  };
}

function DepartmentModalForm({
  department,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  department?: { id: number; name: string; description: string | null };
  onSuccess: () => void;
  onCancel: () => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const action = department
    ? updateDepartmentAction.bind(null, department.id)
    : createDepartmentAction;

  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    onPendingChange(isPending);
  }, [isPending, onPendingChange]);

  useEffect(() => {
    if (state?.success) {
      onSuccess();
    }
  }, [state?.success, onSuccess]);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}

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
          defaultValue={department?.name ?? ""}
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
        <textarea
          id="dept-description"
          name="description"
          rows={3}
          defaultValue={department?.description ?? ""}
          placeholder="Brain and nervous system care"
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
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
          {isPending
            ? "Saving..."
            : department
              ? "Save Changes"
              : "Add Department"}
        </Button>
      </div>
    </form>
  );
}

export function DepartmentModal({ department }: DepartmentModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  return (
    <>
      {department ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Button>
      ) : (
        <Button type="button" onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Department
        </Button>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={department ? "Edit Department" : "Add Department"}
        description={
          department
            ? "Update department name and description."
            : "Create a new hospital clinical department."
        }
        preventClose={isPending}
        size="md"
      >
        <DepartmentModalForm
          department={department}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
