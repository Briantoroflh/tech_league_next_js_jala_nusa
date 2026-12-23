import { z } from "zod";

export const activeTripQuerySchema = z.object({
  vesselId: z.coerce
    .number()
    .int("vesselId harus bilangan bulat")
    .positive("vesselId harus lebih dari 0")
    .optional(),
});

export type ActiveTripQueryInput = z.infer<typeof activeTripQuerySchema>;
