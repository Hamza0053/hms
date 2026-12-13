import { z } from "zod";

export const prescriptionItemSchema = z.object({
  medicationName: z.string().trim().min(1, "Medication name is required.").max(150),
  dosage: z.string().trim().min(1, "Dosage is required.").max(100),
  frequency: z.string().trim().min(1, "Frequency is required.").max(100),
  duration: z.string().trim().min(1, "Duration is required.").max(100),
  notes: z.string().trim().max(300).optional(),
});

export const createConsultationSchema = z.object({
  appointmentId: z.coerce.number().int().positive("Select an appointment."),
  symptoms: z.string().trim().min(2, "Symptoms are required.").max(2000),
  diagnosis: z.string().trim().min(2, "Diagnosis is required.").max(2000),
  treatmentNotes: z.string().trim().max(2000).optional(),
  followUpDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  prescriptionInstructions: z.string().trim().max(1000).optional(),
  items: z.array(prescriptionItemSchema).default([]),
});

export type PrescriptionItemInput = z.infer<typeof prescriptionItemSchema>;
export type CreateConsultationInput = z.infer<typeof createConsultationSchema>;
