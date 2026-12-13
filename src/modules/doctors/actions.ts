"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/rbac";
import { updateDoctorProfile } from "@/modules/doctors/queries";
import { updateDoctorSchema } from "@/modules/doctors/schemas";

export interface DoctorActionState {
  error?: string;
  success?: string;
}

export async function updateDoctorAction(
  doctorId: number,
  _prevState: DoctorActionState | undefined,
  formData: FormData
): Promise<DoctorActionState> {
  try {
    await requireActionAuth(["admin"]);
    const parsed = updateDoctorSchema.safeParse({
      departmentId: formData.get("departmentId"),
      specialization: formData.get("specialization"),
      qualification: formData.get("qualification"),
      consultationFee: formData.get("consultationFee"),
      availableDays: formData.get("availableDays"),
      startTime: formData.get("startTime"),
      endTime: formData.get("endTime"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    await updateDoctorProfile(doctorId, parsed.data);
    revalidatePath("/dashboard/doctors");
    revalidatePath(`/dashboard/doctors/${doctorId}`);
    return { success: "Doctor profile and schedule updated." };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to update doctor.",
    };
  }
}
