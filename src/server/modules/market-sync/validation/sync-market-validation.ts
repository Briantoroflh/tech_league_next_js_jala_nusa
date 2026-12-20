import { z } from "zod";

export const syncMarketSchema = z.object({
  portId: z.coerce
    .number()
    .int("portId harus berupa bilangan bulat")
    .positive("portId harus lebih besar dari 0")
    .optional(),
  force: z.boolean().optional().default(false),
});

export type SyncMarketInput = z.infer<typeof syncMarketSchema>;
