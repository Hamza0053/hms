import { z } from "zod";

export const updateDoctorSchema = z
  .object({
    departmentId: z.coerce.number().int().positive("Select a department."),
    specialization: z.string().trim().min(2).max(150),
    qualification: z.string().trim().min(2).max(150),
    consultationFee: z.coerce.number().nonnegative("Fee must be >= 0."),
    availableDays: z.string().trim().min(2).max(100),
    startTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid start time."),
    endTime: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, "Invalid end time."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time.",
    path: ["endTime"],
  });

export type UpdateDoctorInput = z.infer<typeof updateDoctorSchema>;
