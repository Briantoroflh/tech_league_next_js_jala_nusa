import { FunctionTool } from "@google/adk";
import { z } from "zod";
import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";

export function createMarineWeatherTool(
  marineWeatherModule: MarineWeatherModuleContract,
) {
  return new FunctionTool({
    name: "get_marine_weather",
    description:
      "Mengambil data tinggi ombak, kecepatan angin, dan status keselamatan (HIJAU_AMAN, KUNING_WASPADA, MERAH_BAHAYA) untuk setiap zona laut.",
    parameters: z.object({
      simulateStorm: z.boolean().default(false),
    }),
    execute: async ({ simulateStorm }) => {
      const payload = await marineWeatherModule.getZonesWithWeather({
        simulateStorm,
        refresh: true,
      });
      return {
        fetchedAt: payload.fetchedAt,
        isFallback: payload.isFallback,
        simulateStorm: payload.simulateStorm,
        zones: payload.zones.map((z) => ({
          zoneId: z.zoneId,
          zoneCode: z.zoneCode,
          zoneName: z.zoneName,
          waveHeightM: z.waveHeightM,
          windSpeedKnots: z.windSpeedKnots,
          safetyStatus: z.safetyStatus,
        })),
      };
    },
  });
}
