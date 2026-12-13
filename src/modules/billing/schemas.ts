import { z } from "zod";

export const generateBillSchema = z.object({
  appointmentId: z.coerce.number().int().positive("Select an appointment."),
  additionalCharges: z.coerce
    .number()
    .nonnegative("Additional charges cannot be negative.")
    .default(0),
  discount: z.coerce
    .number()
    .nonnegative("Discount cannot be negative.")
    .default(0),
});

export const recordPaymentSchema = z.object({
  billId: z.coerce.number().int().positive("Invalid bill."),
  amount: z.coerce.number().positive("Payment amount must be greater than 0."),
  paymentMethod: z.enum(["cash", "card", "bank_transfer"]),
  referenceNumber: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type GenerateBillInput = z.infer<typeof generateBillSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
