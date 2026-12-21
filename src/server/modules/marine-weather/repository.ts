import "server-only";

import { asc, desc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  fishingZones,
  vZoneWeatherStatus,
  weatherSnapshots,
} from "@/server/db/schema";
import type { SafetyStatus } from "./dto/zone-weather-dto";

export interface ZoneRow {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: string;
  centerLng: string;
}

export interface ZoneWeatherViewRow {
  weatherId: number;
  zoneId: number;
  waveHeightM: string;
  windSpeedKnots: string;
  precipitationMm: string;
  isSimulated: boolean;
  recordedAt: Date;
  safetyStatus: SafetyStatus;
}

export interface InsertWeatherSnapshotInput {
  zoneId: number;
  waveHeightM: number;
  windSpeedKnots: number;
  precipitationMm: number;
  isSimulated: boolean;
}

export class MarineWeatherRepository {
  constructor(private readonly db: Database) {}

  async findAllZones(): Promise<ZoneRow[]> {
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

  async findZoneById(zoneId: number): Promise<ZoneRow | null> {
    const [row] = await this.db
      .select({
        zoneId: fishingZones.zoneId,
        zoneCode: fishingZones.zoneCode,
        zoneName: fishingZones.zoneName,
        centerLat: fishingZones.centerLat,
        centerLng: fishingZones.centerLng,
      })
      .from(fishingZones)
      .where(eq(fishingZones.zoneId, zoneId))
      .limit(1);

    return row ?? null;
  }

  async findLatestSnapshotByZoneId(
    zoneId: number,
    includeSimulated = false,
  ): Promise<ZoneWeatherViewRow | null> {
    const baseQuery = this.db
      .select({
        weatherId: vZoneWeatherStatus.weatherId,
        zoneId: vZoneWeatherStatus.zoneId,
        waveHeightM: vZoneWeatherStatus.waveHeightM,
        windSpeedKnots: vZoneWeatherStatus.windSpeedKnots,
        precipitationMm: vZoneWeatherStatus.precipitationMm,
        isSimulated: vZoneWeatherStatus.isSimulated,
        recordedAt: vZoneWeatherStatus.recordedAt,
        safetyStatus: vZoneWeatherStatus.safetyStatus,
      })
      .from(vZoneWeatherStatus);

    const rows = includeSimulated
      ? await baseQuery
          .where(eq(vZoneWeatherStatus.zoneId, zoneId))
          .orderBy(desc(vZoneWeatherStatus.recordedAt), desc(vZoneWeatherStatus.weatherId))
          .limit(1)
      : await baseQuery
          .where(eq(vZoneWeatherStatus.zoneId, zoneId))
          .orderBy(desc(vZoneWeatherStatus.recordedAt), desc(vZoneWeatherStatus.weatherId))
          .limit(10);

    if (includeSimulated) {
      return rows[0] ?? null;
    }

    return rows.find((row) => !row.isSimulated) ?? null;
  }

  async findLatestRealSnapshotsMap(): Promise<Map<number, ZoneWeatherViewRow>> {
    const rows = await this.db
      .select({
        weatherId: vZoneWeatherStatus.weatherId,
        zoneId: vZoneWeatherStatus.zoneId,
        waveHeightM: vZoneWeatherStatus.waveHeightM,
        windSpeedKnots: vZoneWeatherStatus.windSpeedKnots,
        precipitationMm: vZoneWeatherStatus.precipitationMm,
        isSimulated: vZoneWeatherStatus.isSimulated,
        recordedAt: vZoneWeatherStatus.recordedAt,
        safetyStatus: vZoneWeatherStatus.safetyStatus,
      })
      .from(vZoneWeatherStatus)
      .where(eq(vZoneWeatherStatus.isSimulated, false))
      .orderBy(
        desc(vZoneWeatherStatus.recordedAt),
        desc(vZoneWeatherStatus.weatherId),
      );

    const latestByZone = new Map<number, ZoneWeatherViewRow>();
    for (const row of rows) {
      if (!latestByZone.has(row.zoneId)) {
        latestByZone.set(row.zoneId, row);
      }
    }

    return latestByZone;
  }

  async insertSnapshot(
    input: InsertWeatherSnapshotInput,
  ): Promise<ZoneWeatherViewRow> {
    const [inserted] = await this.db
      .insert(weatherSnapshots)
      .values({
        zoneId: input.zoneId,
        waveHeightM: input.waveHeightM.toFixed(2),
        windSpeedKnots: input.windSpeedKnots.toFixed(2),
        precipitationMm: input.precipitationMm.toFixed(2),
        isSimulated: input.isSimulated,
      })
      .returning({
        weatherId: weatherSnapshots.weatherId,
      });

    const [viewRow] = await this.db
      .select({
        weatherId: vZoneWeatherStatus.weatherId,
        zoneId: vZoneWeatherStatus.zoneId,
        waveHeightM: vZoneWeatherStatus.waveHeightM,
        windSpeedKnots: vZoneWeatherStatus.windSpeedKnots,
        precipitationMm: vZoneWeatherStatus.precipitationMm,
        isSimulated: vZoneWeatherStatus.isSimulated,
        recordedAt: vZoneWeatherStatus.recordedAt,
        safetyStatus: vZoneWeatherStatus.safetyStatus,
      })
      .from(vZoneWeatherStatus)
      .where(eq(vZoneWeatherStatus.weatherId, inserted.weatherId))
      .limit(1);

    return viewRow;
  }
}
