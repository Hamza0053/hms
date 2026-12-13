"use client";

import { useTransition } from "react";
import { toggleUserStatusAction } from "@/modules/auth/actions";

export function UserStatusButton({
  userId,
  isActive,
  isSelf,
}: {
  userId: number;
  isActive: boolean;
  isSelf: boolean;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending || isSelf}
      onClick={() => {
        startTransition(async () => {
          await toggleUserStatusAction(userId, !isActive);
        });
      }}
      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isPending ? "Updating..." : isActive ? "Deactivate" : "Activate"}
    </button>
  );
}
