import { z } from "zod";

export const zoneQuerySchema = z.object({
  portId: z.coerce.number().int().positive().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export type ZoneQuery = z.infer<typeof zoneQuerySchema>;
