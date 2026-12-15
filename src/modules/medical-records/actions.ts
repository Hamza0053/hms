"use server";

import { revalidatePath } from "next/cache";
import { getDoctorIdByUserId, requireActionAuth } from "@/lib/rbac";
import { createConsultationWithPrescription } from "@/modules/medical-records/queries";
import { createConsultationSchema } from "@/modules/medical-records/schemas";

export interface ConsultationActionState {
  error?: string;
  success?: string;
  medicalRecordId?: number;
}

export async function createConsultationAction(
  _prevState: ConsultationActionState | undefined,
  formData: FormData
): Promise<ConsultationActionState> {
  try {
    const user = await requireActionAuth(["doctor"]);
    const doctorId = await getDoctorIdByUserId(user.id);
    if (!doctorId) {
      return { error: "Doctor profile not found." };
    }

    const rawItems = formData.get("itemsJson");
    let parsedItems: unknown = [];
    if (typeof rawItems === "string" && rawItems.trim() !== "") {
      try {
        parsedItems = JSON.parse(rawItems);
      } catch {
        return { error: "Invalid prescription items payload." };
      }
    }

    const parsed = createConsultationSchema.safeParse({
      appointmentId: formData.get("appointmentId"),
      symptoms: formData.get("symptoms"),
      diagnosis: formData.get("diagnosis"),
      treatmentNotes: formData.get("treatmentNotes") || undefined,
      followUpDate: formData.get("followUpDate") || "",
      prescriptionInstructions:
        formData.get("prescriptionInstructions") || undefined,
      items: parsedItems,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    const created = await createConsultationWithPrescription({
      ...parsed.data,
      doctorId,
    });

    revalidatePath("/dashboard/medical-records");
    revalidatePath("/dashboard/appointments");
    revalidatePath("/dashboard");
    return {
      success: "Consultation, prescription, and appointment completion saved.",
      medicalRecordId: created.medicalRecordId,
    };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes("unique")
    ) {
      return {
        error: "A medical record already exists for this appointment.",
      };
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to save consultation.",
    };
  }
}
