"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EditDoctorForm } from "@/modules/doctors/components/edit-doctor-form";
import type { DoctorListItem } from "@/modules/doctors/queries";

export function EditDoctorModal({
  doctor,
  departments,
}: {
  doctor: DoctorListItem;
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
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </Button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`Edit Doctor — ${doctor.full_name}`}
        description="Update department, consultation fee, and weekly schedule."
        preventClose={isPending}
        size="lg"
      >
        <EditDoctorForm
          doctor={doctor}
          departments={departments}
          onSuccess={handleSuccess}
          onCancel={() => setOpen(false)}
          onPendingChange={setIsPending}
        />
      </Dialog>
    </>
  );
}
