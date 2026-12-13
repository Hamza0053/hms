import { z } from "zod";

export const createAppointmentSchema = z.object({
  patientId: z.coerce.number().int().positive().optional(),
  doctorId: z.coerce.number().int().positive("Please select a doctor."),
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date."),
  appointmentTime: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Please select a valid time."),
  reason: z.string().trim().max(500).optional(),
});

export const rescheduleAppointmentSchema = z.object({
  appointmentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date."),
  appointmentTime: z
    .string()
    .regex(/^\d{2}:\d{2}(:\d{2})?$/, "Please select a valid time."),
});

export const appointmentStatusSchema = z.enum([
  "pending",
  "confirmed",
  "completed",
  "cancelled",
]);

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type RescheduleAppointmentInput = z.infer<
  typeof rescheduleAppointmentSchema
>;
