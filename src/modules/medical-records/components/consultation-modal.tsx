"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConsultationForm } from "@/modules/medical-records/components/consultation-form";
import type { PendingConsultationOption } from "@/modules/medical-records/queries";

export function ConsultationModal({
  appointments,
}: {
  appointments: PendingConsultationOption[];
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
        Record Consultation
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
            onSuccess={handleSuccess}
            onCancel={() => setOpen(false)}
            onPendingChange={setIsPending}
          />
        )}
      </Dialog>
    </>
  );
}
