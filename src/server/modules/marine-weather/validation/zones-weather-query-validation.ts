import { z } from "zod";

const booleanQueryParam = z
  .union([z.boolean(), z.enum(["true", "false", "1", "0"])])
  .optional()
  .transform((value) => {
    if (value === undefined) return false;
    if (typeof value === "boolean") return value;
    return value === "true" || value === "1";
  });

export const zonesWeatherQuerySchema = z.object({
  simulateStorm: booleanQueryParam,
  refresh: booleanQueryParam,
});

export type ZonesWeatherQuery = z.infer<typeof zonesWeatherQuerySchema>;
