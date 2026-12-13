import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { query } from "@/lib/db";
import type { UserRole } from "@/types/database";

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  role: UserRole;
}

/**
 * Returns the currently authenticated user from the session, or null.
 */
export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) {
    return null;
  }

  return {
    id: Number(session.user.id),
    email: session.user.email ?? "",
    name: session.user.name ?? "",
    role: session.user.role,
  };
}

/**
 * Server Component guard: ensures user is authenticated and optionally has one of the allowed roles.
 * Redirects to /login if unauthenticated, or /dashboard if unauthorized.
 */
export async function requirePageAuth(
  allowedRoles?: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    redirect("/dashboard");
  }

  return user;
}

/**
 * Server Action / Route Handler guard: verifies active user in DB and enforces role permissions.
 * Throws an Error if unauthenticated, inactive, or unauthorized.
 */
export async function requireActionAuth(
  allowedRoles?: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    throw new Error("Authentication required.");
  }

  const dbResult = await query<{
    id: number;
    email: string;
    full_name: string;
    role: UserRole;
    is_active: boolean;
  }>(
    `SELECT id, email, full_name, role, is_active
     FROM users
     WHERE id = $1
     LIMIT 1`,
    [sessionUser.id]
  );

  const dbUser = dbResult.rows[0];
  if (!dbUser || !dbUser.is_active) {
    throw new Error("Account is inactive or no longer exists.");
  }

  if (allowedRoles && !allowedRoles.includes(dbUser.role)) {
    throw new Error("You do not have permission to perform this action.");
  }

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.full_name,
    role: dbUser.role,
  };
}

/**
 * Resolves the doctor record ID for an authenticated doctor user.
 */
export async function getDoctorIdByUserId(
  userId: number
): Promise<number | null> {
  const result = await query<{ id: number }>(
    `SELECT id FROM doctors WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return result.rows[0]?.id ?? null;
}

/**
 * Resolves the patient record ID for an authenticated patient user.
 */
export async function getPatientIdByUserId(
  userId: number
): Promise<number | null> {
  const result = await query<{ id: number }>(
    `SELECT id FROM patients WHERE user_id = $1 LIMIT 1`,
    [userId]
  );
  return result.rows[0]?.id ?? null;
}
