"use server";

import { revalidatePath } from "next/cache";
import {
  getDoctorIdByUserId,
  getPatientIdByUserId,
  requireActionAuth,
} from "@/lib/rbac";
import {
  createAppointment,
  getAppointmentById,
  rescheduleAppointment,
  updateAppointmentStatus,
} from "@/modules/appointments/queries";
import {
  appointmentStatusSchema,
  createAppointmentSchema,
  rescheduleAppointmentSchema,
} from "@/modules/appointments/schemas";
import type { AppointmentStatus } from "@/types/database";

export interface AppointmentActionState {
  error?: string;
  success?: string;
}

function isUniqueSlotViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const pgErr = error as { code?: string; constraint?: string };
  return (
    pgErr.code === "23505" ||
    pgErr.constraint === "uq_appointments_doctor_slot_active"
  );
}

export async function createAppointmentAction(
  _prevState: AppointmentActionState | undefined,
  formData: FormData
): Promise<AppointmentActionState> {
  try {
    const user = await requireActionAuth(["admin", "receptionist", "patient"]);
    const parsed = createAppointmentSchema.safeParse({
      patientId: formData.get("patientId") || undefined,
      doctorId: formData.get("doctorId"),
      appointmentDate: formData.get("appointmentDate"),
      appointmentTime: formData.get("appointmentTime"),
      reason: formData.get("reason") || undefined,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    let resolvedPatientId: number | null = null;
    if (user.role === "patient") {
      resolvedPatientId = await getPatientIdByUserId(user.id);
      if (!resolvedPatientId) {
        return { error: "Patient profile not found." };
      }
    } else {
      if (!parsed.data.patientId) {
        return { error: "Please select a patient." };
      }
      resolvedPatientId = parsed.data.patientId;
    }

    await createAppointment({
      patientId: resolvedPatientId,
      doctorId: parsed.data.doctorId,
      bookedByUserId: user.id,
      appointmentDate: parsed.data.appointmentDate,
      appointmentTime: parsed.data.appointmentTime,
      reason: parsed.data.reason,
    });

    revalidatePath("/dashboard/appointments");
    revalidatePath("/dashboard");
    return { success: "Appointment booked successfully." };
  } catch (error) {
    if (isUniqueSlotViolation(error)) {
      return {
        error:
          "This doctor already has an active appointment at the selected date and time.",
      };
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to book appointment.",
    };
  }
}

export async function updateAppointmentStatusAction(
  appointmentId: number,
  nextStatus: AppointmentStatus
): Promise<AppointmentActionState> {
  try {
    const user = await requireActionAuth([
      "admin",
      "receptionist",
      "doctor",
      "patient",
    ]);

    const parsedStatus = appointmentStatusSchema.safeParse(nextStatus);
    if (!parsedStatus.success) {
      return { error: "Invalid appointment status." };
    }

    const existing = await getAppointmentById(appointmentId);
    if (!existing) {
      return { error: "Appointment not found." };
    }

    if (user.role === "patient") {
      const patientId = await getPatientIdByUserId(user.id);
      if (!patientId || existing.patient_id !== patientId) {
        return { error: "You can only manage your own appointments." };
      }
      if (parsedStatus.data !== "cancelled") {
        return { error: "Patients can only cancel appointments." };
      }
      if (existing.status === "completed") {
        return { error: "Completed appointments cannot be cancelled." };
      }
    } else if (user.role === "doctor") {
      const doctorId = await getDoctorIdByUserId(user.id);
      if (!doctorId || existing.doctor_id !== doctorId) {
        return { error: "You can only update your own assigned appointments." };
      }
    } else if (user.role === "receptionist") {
      if (parsedStatus.data === "completed") {
        return { error: "Only doctors or admins can mark consultations completed." };
      }
    }

    await updateAppointmentStatus(appointmentId, parsedStatus.data);
    revalidatePath("/dashboard/appointments");
    revalidatePath("/dashboard");
    return { success: `Appointment marked as ${parsedStatus.data}.` };
  } catch (error) {
    if (isUniqueSlotViolation(error)) {
      return {
        error: "Cannot reactivate: another appointment now occupies this slot.",
      };
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to update appointment status.",
    };
  }
}

export async function rescheduleAppointmentAction(
  appointmentId: number,
  _prevState: AppointmentActionState | undefined,
  formData: FormData
): Promise<AppointmentActionState> {
  try {
    await requireActionAuth(["admin", "receptionist"]);
    const parsed = rescheduleAppointmentSchema.safeParse({
      appointmentDate: formData.get("appointmentDate"),
      appointmentTime: formData.get("appointmentTime"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
    }

    const existing = await getAppointmentById(appointmentId);
    if (!existing) {
      return { error: "Appointment not found." };
    }
    if (existing.status === "completed" || existing.status === "cancelled") {
      return { error: "Completed or cancelled appointments cannot be rescheduled." };
    }

    await rescheduleAppointment(
      appointmentId,
      parsed.data.appointmentDate,
      parsed.data.appointmentTime
    );
    revalidatePath("/dashboard/appointments");
    return { success: "Appointment rescheduled." };
  } catch (error) {
    if (isUniqueSlotViolation(error)) {
      return {
        error:
          "This doctor already has an active appointment at the selected date and time.",
      };
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : "Failed to reschedule appointment.",
    };
  }
}
