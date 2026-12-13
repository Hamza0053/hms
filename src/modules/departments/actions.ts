"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/rbac";
import {
  countDoctorsInDepartment,
  createDepartment,
  deleteDepartment,
  updateDepartment,
} from "@/modules/departments/queries";
import { departmentSchema } from "@/modules/departments/schemas";

export interface DepartmentActionState {
  error?: string;
  success?: string;
}

export async function createDepartmentAction(
  _prevState: DepartmentActionState | undefined,
  formData: FormData
): Promise<DepartmentActionState> {
  try {
    await requireActionAuth(["admin"]);
    const parsed = departmentSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description") || undefined,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    await createDepartment(parsed.data);
    revalidatePath("/dashboard/departments");
    return { success: "Department created." };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.toLowerCase().includes("unique")
    ) {
      return { error: "A department with this name already exists." };
    }
    return {
      error:
        error instanceof Error ? error.message : "Failed to create department.",
    };
  }
}

export async function updateDepartmentAction(
  id: number,
  _prevState: DepartmentActionState | undefined,
  formData: FormData
): Promise<DepartmentActionState> {
  try {
    await requireActionAuth(["admin"]);
    const parsed = departmentSchema.safeParse({
      name: formData.get("name"),
      description: formData.get("description") || undefined,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    await updateDepartment(id, parsed.data);
    revalidatePath("/dashboard/departments");
    return { success: "Department updated." };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to update department.",
    };
  }
}

export async function deleteDepartmentAction(
  id: number
): Promise<DepartmentActionState> {
  try {
    await requireActionAuth(["admin"]);
    const doctorCount = await countDoctorsInDepartment(id);
    if (doctorCount > 0) {
      return {
        error: "Cannot delete a department that still has assigned doctors.",
      };
    }

    await deleteDepartment(id);
    revalidatePath("/dashboard/departments");
    return { success: "Department deleted." };
  } catch (error) {
    return {
      error:
        error instanceof Error ? error.message : "Failed to delete department.",
    };
  }
}
