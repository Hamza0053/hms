"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import {
  createPatientAction,
  updatePatientAction,
} from "@/modules/patients/actions";
import { PatientForm } from "@/modules/patients/components/patient-form";
import type { PatientRow } from "@/types/database";

export function PatientModal({ patient }: { patient?: PatientRow }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  const action = patient
    ? updatePatientAction.bind(null, patient.id)
    : createPatientAction;

  return (
    <>
      {patient ? (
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
          Add Patient
        </Button>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={patient ? `Edit Patient (${patient.patient_code})` : "Add Patient"}
        description={
          patient
            ? "Update patient demographics and emergency contact details."
            : "Register a new walk-in patient record."
        }
        preventClose={isPending}
        size="xl"
      >
        <PatientForm
          action={action}
          defaultValues={patient}
          submitLabel={patient ? "Save Changes" : "Register Patient"}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
