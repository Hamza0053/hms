const { z } = require("zod");

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

const registerPatientSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(150),
  email: z.string().trim().email("Please enter a valid email address.").max(255),
  phone: z.string().trim().min(7, "Valid phone number is required.").max(30),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
  dateOfBirth: z.string().optional().or(z.literal("")),
  gender: z.enum(["male", "female", "other"]).optional().or(z.literal("")),
});

module.exports = { loginSchema, registerPatientSchema };
