import { and, desc, eq } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  tripGpsLogs,
  watchdogAlerts,
  weatherSnapshots,
} from "@/server/db/jalanusa-schema";
import {
  buildGoogleMapsLink,
  type WatchdogResolutionStatus,
} from "./model/watchdog-model";

export interface GpsLogInsertItem {
  tripId: number;
  latitude: number;
  longitude: number;
  recordedAt: Date;
}

export interface GpsLogRecord {
  gpsLogId: number;
  tripId: number;
  latitude: number;
  longitude: number;
  recordedAt: Date;
  googleMapsUrl: string;
}

export interface WatchdogAlertRecord {
  alertId: number;
  tripId: number;
  weatherId: number;
  lastGpsLogId: number | null;
  triggeredAt: Date;
  isSimulated: boolean;
  resolutionStatus: WatchdogResolutionStatus;
  verifiedBy: number | null;
  verifiedAt: Date | null;
  verificationNotes: string | null;
}

function mapGpsRow(row: {
  gpsLogId: number;
  tripId: number;
  latitude: string;
  longitude: string;
  recordedAt: Date;
}): GpsLogRecord {
  const latitude = Number(row.latitude);
  const longitude = Number(row.longitude);
  return {
    gpsLogId: row.gpsLogId,
    tripId: row.tripId,
    latitude,
    longitude,
    recordedAt: row.recordedAt,
    googleMapsUrl: buildGoogleMapsLink(latitude, longitude),
  };
}

export class SafetyWatchdogRepository {
  constructor(private readonly db: Database) {}

  async insertGpsLogsWithDedup(items: GpsLogInsertItem[]): Promise<{
    saved: GpsLogRecord[];
    skippedDuplicatesCount: number;
  }> {
    const saved: GpsLogRecord[] = [];
    let skippedDuplicatesCount = 0;

    for (const item of items) {
      const latStr = item.latitude.toFixed(6);
      const lngStr = item.longitude.toFixed(6);

      const [existing] = await this.db
        .select({
          gpsLogId: tripGpsLogs.gpsLogId,
          tripId: tripGpsLogs.tripId,
          latitude: tripGpsLogs.latitude,
          longitude: tripGpsLogs.longitude,
          recordedAt: tripGpsLogs.recordedAt,
        })
        .from(tripGpsLogs)
        .where(
          and(
            eq(tripGpsLogs.tripId, item.tripId),
            eq(tripGpsLogs.latitude, latStr),
            eq(tripGpsLogs.longitude, lngStr),
            eq(tripGpsLogs.recordedAt, item.recordedAt),
          ),
        )
        .limit(1);

      if (existing) {
        skippedDuplicatesCount += 1;
        saved.push(mapGpsRow(existing));
        continue;
      }

      const [inserted] = await this.db
        .insert(tripGpsLogs)
        .values({
          tripId: item.tripId,
          latitude: latStr,
          longitude: lngStr,
          recordedAt: item.recordedAt,
        })
        .returning();

      saved.push(mapGpsRow(inserted));
    }

    return { saved, skippedDuplicatesCount };
  }

  async findLatestGpsByTrip(tripId: number): Promise<GpsLogRecord | null> {
    const [row] = await this.db
      .select({
        gpsLogId: tripGpsLogs.gpsLogId,
        tripId: tripGpsLogs.tripId,
        latitude: tripGpsLogs.latitude,
        longitude: tripGpsLogs.longitude,
        recordedAt: tripGpsLogs.recordedAt,
      })
      .from(tripGpsLogs)
      .where(eq(tripGpsLogs.tripId, tripId))
      .orderBy(desc(tripGpsLogs.recordedAt), desc(tripGpsLogs.gpsLogId))
      .limit(1);

    return row ? mapGpsRow(row) : null;
  }

  async findLatestWeatherSnapshotIdByZone(
    zoneId: number,
  ): Promise<number | null> {
    const [row] = await this.db
      .select({ weatherId: weatherSnapshots.weatherId })
      .from(weatherSnapshots)
      .where(eq(weatherSnapshots.zoneId, zoneId))
      .orderBy(desc(weatherSnapshots.recordedAt))
      .limit(1);

    return row?.weatherId ?? null;
  }

  async findLatestOpenAlertByTrip(
    tripId: number,
  ): Promise<WatchdogAlertRecord | null> {
    const [row] = await this.db
      .select()
      .from(watchdogAlerts)
      .where(
        and(
          eq(watchdogAlerts.tripId, tripId),
          eq(watchdogAlerts.resolutionStatus, "OPEN"),
        ),
      )
      .orderBy(desc(watchdogAlerts.triggeredAt), desc(watchdogAlerts.alertId))
      .limit(1);

    return row ?? null;
  }

  async createWatchdogAlert(input: {
    tripId: number;
    weatherId: number;
    lastGpsLogId: number | null;
    isSimulated: boolean;
  }): Promise<WatchdogAlertRecord> {
    const [row] = await this.db
      .insert(watchdogAlerts)
      .values({
        tripId: input.tripId,
        weatherId: input.weatherId,
        lastGpsLogId: input.lastGpsLogId,
        isSimulated: input.isSimulated,
        resolutionStatus: "OPEN",
      })
      .returning();

    return row;
  }

  async findAlertById(alertId: number): Promise<WatchdogAlertRecord | null> {
    const [row] = await this.db
      .select()
      .from(watchdogAlerts)
      .where(eq(watchdogAlerts.alertId, alertId))
      .limit(1);

    return row ?? null;
  }

  async resolveAlert(input: {
    alertId: number;
    resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
    verifiedBy: number;
    verifiedAt: Date;
    verificationNotes: string | null;
  }): Promise<WatchdogAlertRecord | null> {
    const [row] = await this.db
      .update(watchdogAlerts)
      .set({
        resolutionStatus: input.resolutionStatus,
        verifiedBy: input.verifiedBy,
        verifiedAt: input.verifiedAt,
        verificationNotes: input.verificationNotes,
      })
      .where(eq(watchdogAlerts.alertId, input.alertId))
      .returning();

    return row ?? null;
  }
}
