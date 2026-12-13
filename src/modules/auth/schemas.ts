import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const registerPatientSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(150),
  email: z.string().trim().email("Please enter a valid email address.").max(255),
  phone: z.string().trim().min(7, "Valid phone number is required.").max(30),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
});

export const createStaffUserSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required.").max(150),
    email: z.string().trim().email("Please enter a valid email address.").max(255),
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(6, "Password must be at least 6 characters.").max(100),
    role: z.enum(["admin", "receptionist", "doctor"]),
    departmentId: z.coerce.number().int().positive().optional(),
    specialization: z.string().trim().max(150).optional(),
    qualification: z.string().trim().max(150).optional(),
    consultationFee: z.coerce.number().nonnegative().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === "doctor") {
      if (!data.departmentId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Department is required for doctors.",
          path: ["departmentId"],
        });
      }
      if (!data.specialization) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Specialization is required for doctors.",
          path: ["specialization"],
        });
      }
      if (!data.qualification) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Qualification is required for doctors.",
          path: ["qualification"],
        });
      }
      if (data.consultationFee === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Consultation fee is required for doctors.",
          path: ["consultationFee"],
        });
      }
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterPatientInput = z.infer<typeof registerPatientSchema>;
export type CreateStaffUserInput = z.infer<typeof createStaffUserSchema>;
