import { z } from "zod";

export const listTripsQuerySchema = z.object({
  range: z.enum(["30", "90", "all"]).default("all"),
  vesselId: z.coerce
    .number()
    .int("vesselId harus bilangan bulat")
    .positive("vesselId harus lebih dari 0")
    .optional(),
  status: z
    .enum([
      "DRAFT",
      "APPROVED",
      "IN_PROGRESS",
      "COMPLETED",
      "OVERDUE",
      "CANCELLED",
    ])
    .optional(),
  q: z.string().trim().max(100, "Kata kunci maksimal 100 karakter").optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(5),
});

export type ListTripsQueryInput = z.infer<typeof listTripsQuerySchema>;
