import "server-only";

import { and, asc, eq, max } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  fishingZones,
  fishMarketPrices,
  fishSpecies,
  ports,
  zoneFishSeasons,
} from "@/server/db/schema";

export interface PortCoordinateRow {
  portId: number;
  portName: string;
  latitude: string;
  longitude: string;
}

export interface FishingZoneRow {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: string;
  centerLng: string;
}

export interface FishSpeciesRow {
  fishId: number;
  commonName: string;
}

export interface FishPriceLookupRow {
  fishId: number;
  pricePerKg: string;
}

export interface ZoneSeasonCatchRow {
  zoneId: number;
  fishId: number;
  baselineCatchKg: string;
}

export class FishingZonesRepository {
  constructor(private readonly db: Database) {}

  async findPortById(portId: number): Promise<PortCoordinateRow | null> {
    const [row] = await this.db
      .select({
        portId: ports.portId,
        portName: ports.portName,
        latitude: ports.latitude,
        longitude: ports.longitude,
      })
      .from(ports)
      .where(eq(ports.portId, portId))
      .limit(1);

    return row ?? null;
  }

  async findAllZones(): Promise<FishingZoneRow[]> {
    return this.db
      .select({
        zoneId: fishingZones.zoneId,
        zoneCode: fishingZones.zoneCode,
        zoneName: fishingZones.zoneName,
        centerLat: fishingZones.centerLat,
        centerLng: fishingZones.centerLng,
      })
      .from(fishingZones)
      .orderBy(asc(fishingZones.zoneId));
  }

  async findAllFishSpecies(): Promise<FishSpeciesRow[]> {
    return this.db
      .select({
        fishId: fishSpecies.fishId,
        commonName: fishSpecies.commonName,
      })
      .from(fishSpecies)
      .orderBy(asc(fishSpecies.fishId));
  }

  async findLatestPrices(portId?: number): Promise<Map<number, number>> {
    const latestDateQuery = this.db
      .select({ latestDate: max(fishMarketPrices.effectiveDate) })
      .from(fishMarketPrices);

    const [latestForPort] =
      portId !== undefined
        ? await latestDateQuery.where(eq(fishMarketPrices.portId, portId))
        : await latestDateQuery;

    let targetPortId = portId;
    let targetDate = latestForPort?.latestDate ?? null;

    // Jika port yang dipilih belum punya histori harga, fallback ke tanggal terbaru global.
    if (!targetDate && portId !== undefined) {
      const [latestGlobal] = await this.db
        .select({ latestDate: max(fishMarketPrices.effectiveDate) })
        .from(fishMarketPrices);
      targetDate = latestGlobal?.latestDate ?? null;
      targetPortId = undefined;
    }

    const priceMap = new Map<number, number>();
    if (!targetDate) return priceMap;

    const conditions = [eq(fishMarketPrices.effectiveDate, targetDate)];
    if (targetPortId !== undefined) {
      conditions.push(eq(fishMarketPrices.portId, targetPortId));
    }

    const rows: FishPriceLookupRow[] = await this.db
      .select({
        fishId: fishMarketPrices.fishId,
        pricePerKg: fishMarketPrices.pricePerKg,
      })
      .from(fishMarketPrices)
      .where(and(...conditions));

    for (const row of rows) {
      const parsed = Number(row.pricePerKg);
      if (Number.isFinite(parsed) && parsed > 0) {
        priceMap.set(row.fishId, Math.round(parsed));
      }
    }

    return priceMap;
  }

  async findSeasonBaselineCatches(month: number): Promise<Map<string, number>> {
    const rows: ZoneSeasonCatchRow[] = await this.db
      .select({
        zoneId: zoneFishSeasons.zoneId,
        fishId: zoneFishSeasons.fishId,
        baselineCatchKg: zoneFishSeasons.baselineCatchKg,
      })
      .from(zoneFishSeasons)
      .where(eq(zoneFishSeasons.monthNumber, month));

    const catchMap = new Map<string, number>();
    for (const row of rows) {
      const parsed = Number(row.baselineCatchKg);
      if (Number.isFinite(parsed) && parsed > 0) {
        catchMap.set(`${row.zoneId}:${row.fishId}`, Math.round(parsed));
      }
    }

    return catchMap;
  }
}
