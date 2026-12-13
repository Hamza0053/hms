"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { CreateStaffForm } from "@/modules/auth/components/create-staff-form";

export function CreateStaffModal({
  departments,
}: {
  departments: { id: number; name: string }[];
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
      <Button onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        Add Staff User
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Add Staff User"
        description="Create a new admin, receptionist, or doctor account."
        preventClose={isPending}
        size="lg"
      >
        <CreateStaffForm
          departments={departments}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
