import { z } from "zod";

export const respondHazardValidationSchema = z.object({
  tripId: z.number().int().positive("tripId harus berupa bilangan bulat positif."),
  responseStatus: z.enum(["SAFE", "SOS"]),
  latitude: z.number().finite().min(-90).max(90).optional(),
  longitude: z.number().finite().min(-180).max(180).optional(),
  notes: z.string().trim().max(500).optional(),
});

export type RespondHazardInput = z.infer<typeof respondHazardValidationSchema>;
