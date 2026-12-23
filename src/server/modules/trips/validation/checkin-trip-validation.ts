import { z } from "zod";

export const checkinTripSchema = z.object({
  actualProfit: z
    .number({ error: "actualProfit harus berupa angka" })
    .finite("actualProfit harus angka valid")
    .min(0, "actualProfit tidak boleh negatif")
    .max(10_000_000_000, "actualProfit melebihi batas wajar"),
});

export type CheckinTripInput = z.infer<typeof checkinTripSchema>;
