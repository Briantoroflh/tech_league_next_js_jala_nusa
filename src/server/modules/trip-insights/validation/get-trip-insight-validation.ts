import { z } from "zod";

export const getTripInsightQuerySchema = z.object({
  tripId: z.coerce.number().int().positive().optional(),
  refresh: z
    .enum(["true", "false", "1", "0"])
    .optional()
    .transform((value) => value === "true" || value === "1"),
});

export type GetTripInsightQueryInput = z.infer<
  typeof getTripInsightQuerySchema
>;

export const llmInsightPayloadSchema = z.object({
  items: z
    .array(
      z.object({
        severity: z.enum(["negative", "warning", "positive"]),
        headline: z.string().trim().min(5).max(110),
        detail: z.string().trim().min(5).max(160),
      }),
    )
    .min(2)
    .max(4),
});
