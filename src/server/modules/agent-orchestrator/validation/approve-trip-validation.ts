import { z } from "zod";

export const approveTripSchema = z.object({
  sessionId: z.string().uuid("sessionId harus berupa UUID valid."),
  selectedZoneId: z.number().int().positive(),
});
