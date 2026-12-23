import { z } from "zod";

export const resolveAlertValidationSchema = z.object({
  resolutionStatus: z.enum(["VERIFIED_ARRIVED", "ESCALATED_SAR"]),
  verificationNotes: z.string().trim().max(500).optional(),
});

export type ResolveAlertInput = z.infer<typeof resolveAlertValidationSchema>;
