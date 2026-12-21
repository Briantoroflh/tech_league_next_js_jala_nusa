import { FunctionTool } from "@google/adk";
import { z } from "zod";
import type { MarketSyncModuleContract } from "@/server/modules/market-sync/contract";

export function createMarketSyncTool(marketSyncModule: MarketSyncModuleContract) {
  return new FunctionTool({
    name: "sync_fish_market_data",
    description:
      "Menyinkronkan harga ikan harian TPI dan data musim ikan terbaru untuk dermaga tertentu.",
    parameters: z.object({
      portId: z.number().int().positive().optional(),
    }),
    execute: async ({ portId }) => {
      const syncResult = await marketSyncModule.syncMarketData(portId, false);
      return {
        syncedAt: syncResult.syncedAt,
        portId: syncResult.portId,
        portName: syncResult.portName,
        season: syncResult.season,
        source: syncResult.source,
        updatedCount: syncResult.updatedCount,
        sampleCommodities: syncResult.commodities.slice(0, 6).map((c) => ({
          commonName: c.commonName,
          pricePerKg: c.pricePerKg,
        })),
      };
    },
  });
}
