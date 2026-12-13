"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/rbac";
import {
  createBillForAppointment,
  recordPaymentForBill,
} from "@/modules/billing/queries";
import {
  generateBillSchema,
  recordPaymentSchema,
} from "@/modules/billing/schemas";

export interface BillingActionState {
  error?: string;
  success?: string;
}

export async function generateBillAction(
  _prevState: BillingActionState | undefined,
  formData: FormData
): Promise<BillingActionState> {
  try {
    const user = await requireActionAuth(["admin", "receptionist"]);
    const parsed = generateBillSchema.safeParse({
      appointmentId: formData.get("appointmentId"),
      additionalCharges: formData.get("additionalCharges") || 0,
      discount: formData.get("discount") || 0,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    const created = await createBillForAppointment({
      ...parsed.data,
      createdByUserId: user.id,
    });

    revalidatePath("/dashboard/billing");
    revalidatePath("/dashboard");
    return { success: `Bill generated (${created.billNumber}).` };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes("unique")
    ) {
      return { error: "A bill already exists for this appointment." };
    }
    return {
      error:
        error instanceof Error ? error.message : "Failed to generate bill.",
    };
  }
}

export async function recordPaymentAction(
  _prevState: BillingActionState | undefined,
  formData: FormData
): Promise<BillingActionState> {
  try {
    const user = await requireActionAuth(["admin", "receptionist"]);
    const parsed = recordPaymentSchema.safeParse({
      billId: formData.get("billId"),
      amount: formData.get("amount"),
      paymentMethod: formData.get("paymentMethod"),
      referenceNumber: formData.get("referenceNumber") || undefined,
      notes: formData.get("notes") || undefined,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    const result = await recordPaymentForBill({
      ...parsed.data,
      recordedByUserId: user.id,
    });

    revalidatePath("/dashboard/billing");
    revalidatePath(`/dashboard/billing/${parsed.data.billId}`);
    revalidatePath("/dashboard");
    return {
      success: `Payment recorded. Bill status is now ${result.newStatus.replace("_", " ")}.`,
    };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to record payment.",
    };
  }
}
