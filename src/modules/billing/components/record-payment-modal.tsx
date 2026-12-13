"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { RecordPaymentForm } from "@/modules/billing/components/record-payment-form";

export function RecordPaymentModal({
  billId,
  remainingBalance,
}: {
  billId: number;
  remainingBalance: number;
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
        onClick={() => setOpen(true)}
        className="print:hidden"
      >
        <Plus className="h-4 w-4" />
        Record Payment
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Record Payment"
        description="Record a partial or full payment against this invoice."
        preventClose={isPending}
        size="md"
      >
        <RecordPaymentForm
          billId={billId}
          remainingBalance={remainingBalance}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
