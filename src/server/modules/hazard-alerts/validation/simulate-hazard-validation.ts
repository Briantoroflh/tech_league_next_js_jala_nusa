import { z } from "zod";

export const simulateHazardValidationSchema = z.object({
  hazardType: z
    .enum(["TSUNAMI_EARTHQUAKE", "EXTREME_WAVE"])
    .default("TSUNAMI_EARTHQUAKE"),
  magnitude: z.number().min(4.0).max(9.9).optional(),
  depthKm: z.number().min(1).max(700).optional(),
  waveHeightM: z.number().min(2.5).max(15).optional(),
  epicenterLat: z.number().min(-90).max(90).optional(),
  epicenterLng: z.number().min(-180).max(180).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
});

export type SimulateHazardInput = z.infer<
  typeof simulateHazardValidationSchema
>;
