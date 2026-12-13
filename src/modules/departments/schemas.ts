import { z } from "zod";

export const departmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Department name must be at least 2 characters.")
    .max(100),
  description: z.string().trim().max(500).optional(),
});

export type DepartmentInput = z.infer<typeof departmentSchema>;
