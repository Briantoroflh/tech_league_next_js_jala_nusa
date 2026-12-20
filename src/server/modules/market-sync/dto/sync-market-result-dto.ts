import type { MarketCommodityDto } from "./market-commodity-dto";

export interface SyncMarketResultDto {
  syncedAt: string;
  portId: number;
  portName: string;
  source: string;
  updatedCount: number;
  season: string;
  commodities: MarketCommodityDto[];
}
