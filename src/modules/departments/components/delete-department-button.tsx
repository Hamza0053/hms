"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { deleteDepartmentAction } from "@/modules/departments/actions";

export function DeleteDepartmentButton({
  id,
  name,
  disabled,
}: {
  id: number;
  name: string;
  disabled: boolean;
}) {
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <ConfirmDialog
        triggerLabel="Delete"
        title={`Delete ${name}?`}
        description="This action cannot be undone. Departments with assigned doctors cannot be deleted."
        confirmLabel="Delete Department"
        disabled={disabled}
        onConfirm={async () => {
          setError(null);
          const res = await deleteDepartmentAction(id);
          if (res.error) {
            setError(res.error);
          }
        }}
      />
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
