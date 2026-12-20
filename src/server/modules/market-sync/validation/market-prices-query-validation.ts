import { z } from "zod";

export const marketPricesQuerySchema = z.object({
  portId: z.coerce
    .number()
    .int("portId harus berupa bilangan bulat")
    .positive("portId harus lebih besar dari 0")
    .optional(),
  zoneId: z.coerce
    .number()
    .int("zoneId harus berupa bilangan bulat")
    .positive("zoneId harus lebih besar dari 0")
    .optional(),
  month: z.coerce
    .number()
    .int("month harus berupa bilangan bulat")
    .min(1, "month harus antara 1 sampai 12")
    .max(12, "month harus antara 1 sampai 12")
    .optional(),
});

export type MarketPricesQuery = z.infer<typeof marketPricesQuerySchema>;
