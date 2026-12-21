import { z } from "zod";

export const planTripSchema = z.object({
  vesselId: z.number().int().positive(),
  fuelLiters: z.number().positive().max(1000),
  iceKg: z.number().min(0).max(5000),
  departureTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Format jam berangkat harus HH:mm."),
  durationHours: z.number().positive().max(72),
  simulateStorm: z.boolean().optional().default(false),
});
