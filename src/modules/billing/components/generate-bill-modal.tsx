"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { GenerateBillForm } from "@/modules/billing/components/generate-bill-form";
import type { BillableAppointmentOption } from "@/modules/billing/queries";

export function GenerateBillModal({
  appointments,
}: {
  appointments: BillableAppointmentOption[];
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
        Generate Bill
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Generate Bill"
        description="Create an invoice for a confirmed or completed appointment."
        preventClose={isPending}
        size="lg"
      >
        {appointments.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              No confirmed or completed appointments awaiting billing.
            </p>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : (
          <GenerateBillForm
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
