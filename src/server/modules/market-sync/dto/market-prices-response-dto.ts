import type { MarketCommodityDto } from "./market-commodity-dto";
import type { ZoneCalibrationDto } from "./zone-calibration-dto";

export interface MarketPricesResponseDto {
  portId: number | null;
  portName: string | null;
  zoneId: number | null;
  month: number;
  season: string;
  lastSyncedAt: string | null;
  source: string | null;
  commodities: MarketCommodityDto[];
  calibrations: ZoneCalibrationDto[];
}
