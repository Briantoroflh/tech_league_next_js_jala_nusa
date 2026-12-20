import "server-only";

import { and, asc, desc, eq, max, sql } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  fishingZones,
  fishMarketPrices,
  fishSpecies,
  ports,
  vZoneProfitCalibration,
  zoneFishSeasons,
} from "@/server/db/schema";
import type { MarketPriceRecord } from "./model/market-price-model";
import type { ZoneCalibrationRecord } from "./model/zone-calibration-model";

export interface PortSummaryRecord {
  portId: number;
  portName: string;
}

export interface UpsertMarketPriceInput {
  fishId: number;
  portId: number;
  pricePerKg: string;
  effectiveDate: string;
  dataSource: string;
  syncedAt: Date;
}

export interface UpsertZoneFishSeasonInput {
  zoneId: number;
  fishId: number;
  monthNumber: number;
  baselineCatchKg: string;
}

export interface FindMarketPricesFilter {
  portId?: number;
  zoneId?: number;
  month: number;
  effectiveDate?: string;
}

export class MarketSyncRepository {
  constructor(private readonly db: Database) {}

  async findPortById(portId: number): Promise<PortSummaryRecord | null> {
    const [row] = await this.db
      .select({
        portId: ports.portId,
        portName: ports.portName,
      })
      .from(ports)
      .where(eq(ports.portId, portId))
      .limit(1);

    return row ?? null;
  }

  async findDefaultPort(): Promise<PortSummaryRecord | null> {
    const [row] = await this.db
      .select({
        portId: ports.portId,
        portName: ports.portName,
      })
      .from(ports)
      .orderBy(asc(ports.portId))
      .limit(1);

    return row ?? null;
  }

  async findAllZoneIds(): Promise<number[]> {
    const rows = await this.db
      .select({ zoneId: fishingZones.zoneId })
      .from(fishingZones)
      .orderBy(asc(fishingZones.zoneId));

    return rows.map((row) => row.zoneId);
  }

  async upsertFishSpecies(commonName: string): Promise<number> {
    const [row] = await this.db
      .insert(fishSpecies)
      .values({ commonName })
      .onConflictDoUpdate({
        target: fishSpecies.commonName,
        set: { commonName },
      })
      .returning({ fishId: fishSpecies.fishId });

    return row.fishId;
  }

  async upsertMarketPrice(input: UpsertMarketPriceInput): Promise<void> {
    await this.db
      .insert(fishMarketPrices)
      .values({
        fishId: input.fishId,
        portId: input.portId,
        pricePerKg: input.pricePerKg,
        effectiveDate: input.effectiveDate,
        dataSource: input.dataSource,
        syncedAt: input.syncedAt,
      })
      .onConflictDoUpdate({
        target: [
          fishMarketPrices.fishId,
          fishMarketPrices.portId,
          fishMarketPrices.effectiveDate,
        ],
        set: {
          pricePerKg: input.pricePerKg,
          dataSource: input.dataSource,
          syncedAt: input.syncedAt,
        },
      });
  }

  async upsertZoneFishSeason(input: UpsertZoneFishSeasonInput): Promise<void> {
    await this.db
      .insert(zoneFishSeasons)
      .values({
        zoneId: input.zoneId,
        fishId: input.fishId,
        monthNumber: input.monthNumber,
        baselineCatchKg: input.baselineCatchKg,
      })
      .onConflictDoUpdate({
        target: [
          zoneFishSeasons.zoneId,
          zoneFishSeasons.fishId,
          zoneFishSeasons.monthNumber,
        ],
        set: {
          baselineCatchKg: input.baselineCatchKg,
        },
      });
  }

  async findLatestEffectiveDate(portId?: number): Promise<string | null> {
    const baseQuery = this.db
      .select({ latestDate: max(fishMarketPrices.effectiveDate) })
      .from(fishMarketPrices);

    const [row] =
      portId !== undefined
        ? await baseQuery.where(eq(fishMarketPrices.portId, portId))
        : await baseQuery;

    return row?.latestDate ?? null;
  }

  async findMarketPrices(
    filter: FindMarketPricesFilter,
  ): Promise<MarketPriceRecord[]> {
    const targetDate =
      filter.effectiveDate ??
      (await this.findLatestEffectiveDate(filter.portId));

    if (!targetDate) {
      return [];
    }

    const conditions = [eq(fishMarketPrices.effectiveDate, targetDate)];
    if (filter.portId !== undefined) {
      conditions.push(eq(fishMarketPrices.portId, filter.portId));
    }

    const rows = await this.db
      .select({
        fishId: fishMarketPrices.fishId,
        commonName: fishSpecies.commonName,
        portId: fishMarketPrices.portId,
        portName: ports.portName,
        pricePerKg: fishMarketPrices.pricePerKg,
        effectiveDate: fishMarketPrices.effectiveDate,
        dataSource: fishMarketPrices.dataSource,
        syncedAt: fishMarketPrices.syncedAt,
        baselineCatchKg:
          filter.zoneId !== undefined
            ? sql<string | null>`(
                SELECT zfs.baseline_catch_kg
                FROM ${zoneFishSeasons} zfs
                WHERE zfs.fish_id = ${fishMarketPrices.fishId}
                  AND zfs.zone_id = ${filter.zoneId}
                  AND zfs.month_number = ${filter.month}
                LIMIT 1
              )`
            : sql<string | null>`(
                SELECT AVG(zfs.baseline_catch_kg)::numeric(8,2)::text
                FROM ${zoneFishSeasons} zfs
                WHERE zfs.fish_id = ${fishMarketPrices.fishId}
                  AND zfs.month_number = ${filter.month}
              )`,
      })
      .from(fishMarketPrices)
      .innerJoin(fishSpecies, eq(fishMarketPrices.fishId, fishSpecies.fishId))
      .innerJoin(ports, eq(fishMarketPrices.portId, ports.portId))
      .where(and(...conditions))
      .orderBy(desc(fishMarketPrices.syncedAt), asc(fishSpecies.commonName));

    return rows;
  }

  async findZoneCalibrations(): Promise<ZoneCalibrationRecord[]> {
    const rows = await this.db
      .select({
        zoneId: vZoneProfitCalibration.zoneId,
        completedTripsCount: vZoneProfitCalibration.completedTripsCount,
        avgActualProfit: vZoneProfitCalibration.avgActualProfit,
        avgEstimatedNetProfit: vZoneProfitCalibration.avgEstimatedNetProfit,
      })
      .from(vZoneProfitCalibration)
      .orderBy(asc(vZoneProfitCalibration.zoneId));

    return rows;
  }
}
