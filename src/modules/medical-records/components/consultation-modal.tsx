"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConsultationForm } from "@/modules/medical-records/components/consultation-form";
import type { PendingConsultationOption } from "@/modules/medical-records/queries";

export function ConsultationModal({
  appointments,
  defaultAppointmentId,
  triggerLabel = "Record Consultation",
  size = "md",
}: {
  appointments: PendingConsultationOption[];
  defaultAppointmentId?: number;
  triggerLabel?: string;
  size?: "sm" | "md";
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
      <Button
        type="button"
        size={size}
        variant={size === "sm" ? "primary" : "primary"}
        onClick={() => setOpen(true)}
      >
        {size === "sm" ? (
          <FilePlus2 className="h-3.5 w-3.5" />
        ) : (
          <Plus className="h-4 w-4" />
        )}
        {triggerLabel}
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Record Consultation & Prescription"
        description="Complete an assigned appointment by recording clinical findings and medications."
        preventClose={isPending}
        size="2xl"
      >
        {appointments.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              No pending or confirmed appointments awaiting consultation.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <ConsultationForm
            appointments={appointments}
            defaultAppointmentId={defaultAppointmentId}
            onSuccess={handleSuccess}
            onCancel={() => setOpen(false)}
            onPendingChange={setIsPending}
          />
        )}
      </Dialog>
    </>
  );
}
