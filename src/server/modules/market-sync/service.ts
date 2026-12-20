import "server-only";

import type {
  MarketCommodityDto,
  MarketPricesResponseDto,
  MarketSyncModuleContract,
  SyncMarketResultDto,
  ZoneCalibrationDto,
} from "./contract";
import {
  getSeasonLabel,
  mapKkpDatasetRecords,
  MARKET_DATA_SOURCE,
  MARKET_FALLBACK_SOURCE,
} from "./model/kkp-dataset-mapper";
import {
  MarketSyncModuleError,
  type MarketPriceRecord,
} from "./model/market-price-model";
import {
  computeCalibrationFactor,
  DEFAULT_CALIBRATION_FACTOR,
} from "./model/zone-calibration-model";
import type { MarketSyncRepository } from "./repository";

function getJakartaDateParts(date: Date = new Date()): {
  effectiveDate: string;
  month: number;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const monthStr = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  return {
    effectiveDate: `${year}-${monthStr}-${day}`,
    month: Number(monthStr),
  };
}

function toCommodityDto(record: MarketPriceRecord): MarketCommodityDto {
  return {
    fishId: record.fishId,
    commonName: record.commonName,
    pricePerKg: Number(record.pricePerKg),
    baselineCatchKg:
      record.baselineCatchKg !== null ? Number(record.baselineCatchKg) : null,
    effectiveDate: record.effectiveDate,
  };
}

function getLatestSyncMetadata(records: MarketPriceRecord[]): {
  lastSyncedAt: string | null;
  source: string | null;
} {
  if (records.length === 0) {
    return { lastSyncedAt: null, source: null };
  }

  let latestRecord = records[0];
  for (const record of records) {
    if (record.syncedAt.getTime() > latestRecord.syncedAt.getTime()) {
      latestRecord = record;
    }
  }

  return {
    lastSyncedAt: latestRecord.syncedAt.toISOString(),
    source: latestRecord.dataSource,
  };
}

const PRICES_CACHE_TTL_MS = 60 * 60 * 1000; // 1 jam

interface CachedPricesEntry {
  expiresAt: number;
  portId: number | null;
  value: MarketPricesResponseDto;
}

export class MarketSyncService implements MarketSyncModuleContract {
  private readonly previousCalibrationFactors = new Map<number, number>();
  private readonly pricesCache = new Map<string, CachedPricesEntry>();
  private readonly inFlightSyncs = new Map<
    string,
    Promise<SyncMarketResultDto>
  >();

  constructor(private readonly marketSyncRepo: MarketSyncRepository) {}

  invalidateMarketCache(portId?: number): void {
    if (portId === undefined) {
      this.pricesCache.clear();
      return;
    }

    for (const [key, entry] of this.pricesCache.entries()) {
      if (entry.portId === null || entry.portId === portId) {
        this.pricesCache.delete(key);
      }
    }
  }

  async syncMarketData(
    portId?: number,
    force: boolean = false,
  ): Promise<SyncMarketResultDto> {
    const port =
      portId !== undefined
        ? await this.marketSyncRepo.findPortById(portId)
        : await this.marketSyncRepo.findDefaultPort();

    if (!port) {
      throw new MarketSyncModuleError(
        404,
        "PORT_NOT_FOUND",
        portId !== undefined
          ? `Dermaga dengan ID ${portId} tidak ditemukan`
          : "Belum ada data dermaga di database",
      );
    }

    const now = new Date();
    const { effectiveDate, month } = getJakartaDateParts(now);
    const lockKey = `${port.portId}:${effectiveDate}`;

    // Lock anti-stampede: request paralel untuk dermaga & tanggal yang sama
    // berbagi satu eksekusi sinkronisasi yang sedang berjalan.
    const existingInFlight = this.inFlightSyncs.get(lockKey);
    if (existingInFlight) {
      return existingInFlight;
    }

    const syncPromise = this.executeSync(
      port,
      now,
      effectiveDate,
      month,
      force,
    ).finally(() => {
      this.inFlightSyncs.delete(lockKey);
    });

    this.inFlightSyncs.set(lockKey, syncPromise);
    return syncPromise;
  }

  private async executeSync(
    port: { portId: number; portName: string },
    now: Date,
    effectiveDate: string,
    month: number,
    force: boolean,
  ): Promise<SyncMarketResultDto> {
    const season = getSeasonLabel(month);

    if (!force) {
      const existingRows = await this.marketSyncRepo.findMarketPrices({
        portId: port.portId,
        month,
        effectiveDate,
      });

      if (existingRows.length > 0) {
        const meta = getLatestSyncMetadata(existingRows);
        return {
          syncedAt: meta.lastSyncedAt ?? now.toISOString(),
          portId: port.portId,
          portName: port.portName,
          source: meta.source ?? MARKET_DATA_SOURCE,
          updatedCount: 0,
          season,
          commodities: existingRows.map(toCommodityDto),
        };
      }
    }

    try {
      const normalizedEntries = mapKkpDatasetRecords();
      if (normalizedEntries.length === 0) {
        throw new Error("Dataset KKP kosong setelah normalisasi");
      }

      const zoneIds = await this.marketSyncRepo.findAllZoneIds();

      for (const entry of normalizedEntries) {
        const fishId = await this.marketSyncRepo.upsertFishSpecies(
          entry.commonName,
        );

        await this.marketSyncRepo.upsertMarketPrice({
          fishId,
          portId: port.portId,
          pricePerKg: entry.pricePerKg.toFixed(2),
          effectiveDate,
          dataSource: entry.dataSource,
          syncedAt: now,
        });

        for (const zoneId of zoneIds) {
          await this.marketSyncRepo.upsertZoneFishSeason({
            zoneId,
            fishId,
            monthNumber: month,
            baselineCatchKg: entry.baselineCatchKg.toFixed(2),
          });
        }
      }

      const syncedRows = await this.marketSyncRepo.findMarketPrices({
        portId: port.portId,
        month,
        effectiveDate,
      });

      this.invalidateMarketCache(port.portId);

      return {
        syncedAt: now.toISOString(),
        portId: port.portId,
        portName: port.portName,
        source: MARKET_DATA_SOURCE,
        updatedCount: normalizedEntries.length,
        season,
        commodities: syncedRows.map(toCommodityDto),
      };
    } catch (error) {
      const fallbackRows = await this.marketSyncRepo.findMarketPrices({
        portId: port.portId,
        month,
      });

      if (fallbackRows.length > 0) {
        const meta = getLatestSyncMetadata(fallbackRows);
        return {
          syncedAt: meta.lastSyncedAt ?? now.toISOString(),
          portId: port.portId,
          portName: port.portName,
          source: MARKET_FALLBACK_SOURCE,
          updatedCount: 0,
          season,
          commodities: fallbackRows.map(toCommodityDto),
        };
      }

      throw new MarketSyncModuleError(
        500,
        "MARKET_SYNC_FAILED",
        error instanceof Error
          ? error.message
          : "Gagal melakukan sinkronisasi data harga ikan",
      );
    }
  }

  async getLatestPrices(
    portId?: number,
    zoneId?: number,
    month?: number,
  ): Promise<MarketPricesResponseDto> {
    const { effectiveDate, month: currentMonth } = getJakartaDateParts();
    const resolvedMonth = month ?? currentMonth;
    const cacheKey = `${portId ?? "all"}:${zoneId ?? "all"}:${resolvedMonth}:${effectiveDate}`;
    const cached = this.pricesCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const season = getSeasonLabel(resolvedMonth);

    const port =
      portId !== undefined
        ? await this.marketSyncRepo.findPortById(portId)
        : null;

    if (portId !== undefined && !port) {
      throw new MarketSyncModuleError(
        404,
        "PORT_NOT_FOUND",
        `Dermaga dengan ID ${portId} tidak ditemukan`,
      );
    }

    const [priceRows, calibrations] = await Promise.all([
      this.marketSyncRepo.findMarketPrices({
        portId: port?.portId,
        zoneId,
        month: resolvedMonth,
      }),
      this.getZoneCalibrationFactors(),
    ]);

    const filteredCalibrations =
      zoneId !== undefined
        ? calibrations.filter((item) => item.zoneId === zoneId)
        : calibrations;

    const meta = getLatestSyncMetadata(priceRows);
    const resolvedPort = port ?? (priceRows[0]
      ? { portId: priceRows[0].portId, portName: priceRows[0].portName }
      : null);

    const result: MarketPricesResponseDto = {
      portId: resolvedPort?.portId ?? null,
      portName: resolvedPort?.portName ?? null,
      zoneId: zoneId ?? null,
      month: resolvedMonth,
      season,
      lastSyncedAt: meta.lastSyncedAt,
      source: meta.source,
      commodities: priceRows.map(toCommodityDto),
      calibrations: filteredCalibrations,
    };

    this.pricesCache.set(cacheKey, {
      expiresAt: Date.now() + PRICES_CACHE_TTL_MS,
      portId: portId ?? null,
      value: result,
    });

    return result;
  }

  async getZoneCalibrationFactors(): Promise<ZoneCalibrationDto[]> {
    const rows = await this.marketSyncRepo.findZoneCalibrations();

    return rows.map((row) => {
      const avgActualProfit =
        row.avgActualProfit !== null ? Number(row.avgActualProfit) : null;
      const avgEstimatedNetProfit =
        row.avgEstimatedNetProfit !== null
          ? Number(row.avgEstimatedNetProfit)
          : null;
      const previousFactor =
        this.previousCalibrationFactors.get(row.zoneId) ??
        DEFAULT_CALIBRATION_FACTOR;

      const calibrationFactor = computeCalibrationFactor(
        avgActualProfit,
        avgEstimatedNetProfit,
        previousFactor,
      );

      this.previousCalibrationFactors.set(row.zoneId, calibrationFactor);

      return {
        zoneId: row.zoneId,
        completedTripsCount: row.completedTripsCount,
        avgActualProfit,
        avgEstimatedNetProfit,
        calibrationFactor,
      };
    });
  }
}
