import { z } from "zod";

const HHMM_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const evaluateZonesSchema = z.object({
  vesselId: z.coerce
    .number()
    .int("vesselId harus berupa bilangan bulat")
    .positive("vesselId harus lebih besar dari 0"),
  fuelLiters: z.coerce
    .number()
    .positive("fuelLiters harus lebih besar dari 0")
    .max(1000, "fuelLiters maksimal 1000 liter"),
  iceKg: z.coerce
    .number()
    .min(0, "iceKg tidak boleh negatif")
    .max(2000, "iceKg maksimal 2000 kg"),
  departureTime: z
    .string()
    .trim()
    .regex(HHMM_REGEX, "departureTime harus berformat HH:MM (contoh: 04:30)"),
  durationHours: z.coerce
    .number()
    .positive("durationHours harus lebih besar dari 0")
    .max(72, "durationHours maksimal 72 jam"),
  simulateStorm: z.boolean().optional().default(false),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export type EvaluateZonesValidationInput = z.infer<typeof evaluateZonesSchema>;
