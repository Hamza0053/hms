"use server";

import bcrypt from "bcryptjs";
import { AuthError } from "next-auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/auth";
import { requireActionAuth } from "@/lib/rbac";
import {
  createPatientAccount,
  createStaffAccount,
  findUserByEmail,
  setUserActiveStatus,
} from "@/modules/auth/queries";
import {
  createStaffUserSchema,
  loginSchema,
  registerPatientSchema,
} from "@/modules/auth/schemas";

export interface ActionResult {
  error?: string;
  success?: string;
}

export async function loginAction(
  _prevState: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid login credentials.",
    };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password, or account is inactive." };
    }
    throw error; // Re-throw NEXT_REDIRECT
  }

  return {};
}

export async function registerPatientAction(
  _prevState: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  const genderValue = formData.get("gender");
  const parsed = registerPatientSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
    dateOfBirth: formData.get("dateOfBirth") || undefined,
    gender: genderValue ? String(genderValue) : undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
    };
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return { error: "An account with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await createPatientAccount({
    ...parsed.data,
    passwordHash,
  });

  redirect("/login?registered=1");
}

export async function logoutAction(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}

export async function createStaffUserAction(
  _prevState: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  try {
    await requireActionAuth(["admin"]);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Unauthorized.",
    };
  }

  const parsed = createStaffUserSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    password: formData.get("password"),
    role: formData.get("role"),
    departmentId: formData.get("departmentId") || undefined,
    specialization: formData.get("specialization") || undefined,
    qualification: formData.get("qualification") || undefined,
    consultationFee: formData.get("consultationFee") || undefined,
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid user details.",
    };
  }

  const existing = await findUserByEmail(parsed.data.email);
  if (existing) {
    return { error: "A user with this email already exists." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  await createStaffAccount({
    ...parsed.data,
    passwordHash,
  });

  revalidatePath("/dashboard/users");
  return { success: "Staff account created successfully." };
}

export async function toggleUserStatusAction(
  userId: number,
  nextActive: boolean
): Promise<ActionResult> {
  try {
    const actor = await requireActionAuth(["admin"]);
    if (actor.id === userId && !nextActive) {
      return { error: "You cannot deactivate your own account." };
    }

    await setUserActiveStatus(userId, nextActive);
    revalidatePath("/dashboard/users");
    return {
      success: nextActive ? "User activated." : "User deactivated.",
    };
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to update user status.",
    };
  }
}
