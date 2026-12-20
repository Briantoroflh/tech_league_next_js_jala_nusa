import type { MarketCommodityDto } from "./dto/market-commodity-dto";
import type { MarketPricesResponseDto } from "./dto/market-prices-response-dto";
import type { SyncMarketResultDto } from "./dto/sync-market-result-dto";
import type { ZoneCalibrationDto } from "./dto/zone-calibration-dto";

export type {
  MarketCommodityDto,
  MarketPricesResponseDto,
  SyncMarketResultDto,
  ZoneCalibrationDto,
};

export interface MarketSyncModuleContract {
  syncMarketData(
    portId?: number,
    force?: boolean,
  ): Promise<SyncMarketResultDto>;
  getLatestPrices(
    portId?: number,
    zoneId?: number,
    month?: number,
  ): Promise<MarketPricesResponseDto>;
  getZoneCalibrationFactors(): Promise<ZoneCalibrationDto[]>;
  invalidateMarketCache(portId?: number): void;
}
