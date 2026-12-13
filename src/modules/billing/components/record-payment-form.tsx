"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  recordPaymentAction,
  type BillingActionState,
} from "@/modules/billing/actions";

const initialState: BillingActionState = {};

export function RecordPaymentForm({
  billId,
  remainingBalance,
  onSuccess,
  onCancel,
  onPendingChange,
}: {
  billId: number;
  remainingBalance: number;
  onSuccess?: () => void;
  onCancel?: () => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [state, formAction, isPending] = useActionState(
    recordPaymentAction,
    initialState
  );

  useEffect(() => {
    onPendingChange?.(isPending);
  }, [isPending, onPendingChange]);

  useEffect(() => {
    if (state?.success) {
      onSuccess?.();
    }
  }, [state?.success, onSuccess]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="billId" value={billId} />

      {state?.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="amount"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Amount (PKR)
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            min="0.01"
            max={remainingBalance}
            step="0.01"
            defaultValue={remainingBalance}
            required
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="paymentMethod"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Payment Method
          </label>
          <select
            id="paymentMethod"
            name="paymentMethod"
            defaultValue="cash"
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="bank_transfer">Bank Transfer</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="referenceNumber"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Reference Number
          </label>
          <input
            id="referenceNumber"
            name="referenceNumber"
            type="text"
            placeholder="Optional receipt/txn ref"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label
            htmlFor="notes"
            className="mb-1 block text-sm font-medium text-slate-700"
          >
            Notes
          </label>
          <input
            id="notes"
            name="notes"
            type="text"
            placeholder="Optional note"
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Recording..." : "Record Payment"}
        </Button>
      </div>
    </form>
  );
}
