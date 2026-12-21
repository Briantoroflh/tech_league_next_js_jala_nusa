import { FunctionTool } from "@google/adk";
import { z } from "zod";
import type { TripPlannerModuleContract } from "@/server/modules/trip-planner/contract";

export function createTripProfitTool(
  tripPlannerModule: TripPlannerModuleContract,
) {
  return new FunctionTool({
    name: "calculate_trip_profit",
    description:
      "Menghitung estimasi untung bersih, kebutuhan BBM, jangkauan, dan peringkat zona terbaik untuk rencana melaut.",
    parameters: z.object({
      vesselId: z.number().int().positive(),
      fuelLiters: z.number().positive(),
      iceKg: z.number().min(0),
      departureTime: z.string(),
      durationHours: z.number().positive(),
      simulateStorm: z.boolean().default(false),
    }),
    execute: async (input) => {
      const evaluation = await tripPlannerModule.evaluateZones(input);
      return {
        recommendedZoneId: evaluation.recommendedZoneId,
        maxRadiusKm: evaluation.maxRadiusKm,
        returnEta: evaluation.returnEta,
        zones: evaluation.zones.map((z) => ({
          zoneId: z.zoneId,
          zoneCode: z.zoneCode,
          zoneName: z.zoneName,
          distanceKm: z.distanceKm,
          reachable: z.reachable,
          blockedByDanger: z.blockedByDanger,
          safetyStatus: z.safetyStatus,
          waveHeightM: z.waveHeightM,
          targets: z.targets,
          netProfit: z.netProfit,
        })),
      };
    },
  });
}
