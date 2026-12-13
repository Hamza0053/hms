import { z } from "zod";

export const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(150),
  phone: z.string().trim().min(7, "Phone number is required.").max(30),
  email: z.string().trim().email("Invalid email.").max(255).optional().or(z.literal("")),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional().or(z.literal("")),
  bloodGroup: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"])
    .optional()
    .or(z.literal("")),
  address: z.string().trim().max(500).optional().or(z.literal("")),
  emergencyContactName: z.string().trim().max(150).optional().or(z.literal("")),
  emergencyContactPhone: z.string().trim().max(30).optional().or(z.literal("")),
});

export type PatientInput = z.infer<typeof patientSchema>;
