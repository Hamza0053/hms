"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { BookAppointmentForm } from "@/modules/appointments/components/book-appointment-form";
import type {
  DoctorOption,
  PatientOption,
} from "@/modules/appointments/queries";

export function BookAppointmentModal({
  doctors,
  patients,
  showPatientSelect,
}: {
  doctors: DoctorOption[];
  patients: PatientOption[];
  showPatientSelect: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Book Appointment
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Book Appointment"
        description="Schedule a consultation with an available doctor."
        preventClose={isPending}
        size="lg"
      >
        <BookAppointmentForm
          doctors={doctors}
          patients={patients}
          showPatientSelect={showPatientSelect}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
