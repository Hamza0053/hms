"use server";

import { revalidatePath } from "next/cache";
import { getPatientIdByUserId, requireActionAuth } from "@/lib/rbac";
import {
  createWalkInPatient,
  updatePatientById,
} from "@/modules/patients/queries";
import { patientSchema } from "@/modules/patients/schemas";

export interface PatientActionState {
  error?: string;
  success?: string;
}

function parsePatientFormData(formData: FormData) {
  return patientSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    email: formData.get("email") || "",
    dateOfBirth: formData.get("dateOfBirth") || "",
    gender: formData.get("gender") || "",
    bloodGroup: formData.get("bloodGroup") || "",
    address: formData.get("address") || "",
    emergencyContactName: formData.get("emergencyContactName") || "",
    emergencyContactPhone: formData.get("emergencyContactPhone") || "",
  });
}

export async function createPatientAction(
  _prevState: PatientActionState | undefined,
  formData: FormData
): Promise<PatientActionState> {
  try {
    await requireActionAuth(["admin", "receptionist"]);
    const parsed = parsePatientFormData(formData);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    const created = await createWalkInPatient(parsed.data);
    revalidatePath("/dashboard/patients");
    return {
      success: `Patient registered (${created.patientCode}).`,
    };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to register patient.",
    };
  }
}

export async function updatePatientAction(
  patientId: number,
  _prevState: PatientActionState | undefined,
  formData: FormData
): Promise<PatientActionState> {
  try {
    await requireActionAuth(["admin", "receptionist"]);
    const parsed = parsePatientFormData(formData);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    await updatePatientById(patientId, parsed.data);
    revalidatePath("/dashboard/patients");
    revalidatePath(`/dashboard/patients/${patientId}`);
    return { success: "Patient details updated." };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to update patient.",
    };
  }
}

export async function updateOwnProfileAction(
  _prevState: PatientActionState | undefined,
  formData: FormData
): Promise<PatientActionState> {
  try {
    const user = await requireActionAuth(["patient"]);
    const patientId = await getPatientIdByUserId(user.id);
    if (!patientId) {
      return { error: "Patient profile not found." };
    }

    const parsed = parsePatientFormData(formData);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    await updatePatientById(patientId, parsed.data);
    revalidatePath("/dashboard/profile");
    return { success: "Profile updated successfully." };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to update profile.",
    };
  }
}
