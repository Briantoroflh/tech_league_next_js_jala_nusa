import { and, desc, eq, inArray } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  fishingZones,
  hazardEvents,
  hazardTripExposures,
  ports,
  tripGpsLogs,
  trips,
  users,
  vessels,
} from "@/server/db/jalanusa-schema";
import type {
  HazardEventDto,
  HazardExposureDto,
  HazardLastGpsDto,
} from "./contract";
import {
  buildGoogleMapsLink,
  getEvacuationGuidanceByCode,
  type EvacuationGuidanceCode,
  type ExposureResponseStatus,
  type HazardSeverity,
  type HazardSource,
  type HazardType,
  type PositionSource,
} from "./model/hazard-model";

const SIGNAL_LOST_THRESHOLD_MS = 20 * 60 * 1000;

export interface ActiveTripForHazardRecord {
  tripId: number;
  tripCode: string;
  vesselId: number;
  vesselName: string;
  captainId: number;
  vesselOwnerId: number;
  captainName: string;
  departurePortName: string;
  portLat: number;
  portLng: number;
  targetZoneId: number;
  targetZoneCode: string;
  targetZoneName: string;
  targetZoneLat: number;
  targetZoneLng: number;
  lastKnownGps: HazardLastGpsDto | null;
}

export interface CreateHazardEventInput {
  hazardType: HazardType;
  severity: HazardSeverity;
  source: HazardSource;
  externalRef: string | null;
  title: string;
  description: string;
  magnitude: number | null;
  depthKm: number | null;
  waveHeightM: number | null;
  epicenterLat: number;
  epicenterLng: number;
  radiusKm: number;
  hasTsunamiPotential: boolean;
  isSimulated: boolean;
  triggeredBy: number | null;
  occurredAt: Date;
}

export interface CreateExposureItemInput {
  tripId: number;
  distanceKm: number;
  positionSource: PositionSource;
  guidanceCode: EvacuationGuidanceCode;
}

function formatTripCode(tripId: number, createdAt: Date): string {
  return `#JN-${createdAt.getUTCFullYear()}-${String(tripId).padStart(3, "0")}`;
}

export class HazardAlertsRepository {
  constructor(private readonly db: Database) {}

  async findEventByExternalRef(externalRef: string): Promise<number | null> {
    const [row] = await this.db
      .select({ hazardEventId: hazardEvents.hazardEventId })
      .from(hazardEvents)
      .where(eq(hazardEvents.externalRef, externalRef))
      .limit(1);
    return row?.hazardEventId ?? null;
  }

  async listActiveTripsWithPosition(): Promise<ActiveTripForHazardRecord[]> {
    const rows = await this.db
      .select({
        tripId: trips.tripId,
        createdAt: trips.createdAt,
        vesselId: vessels.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        vesselOwnerId: vessels.ownerId,
        captainName: users.fullName,
        departurePortName: ports.portName,
        portLat: ports.latitude,
        portLng: ports.longitude,
        targetZoneId: fishingZones.zoneId,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        targetZoneLat: fishingZones.centerLat,
        targetZoneLng: fishingZones.centerLng,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(inArray(trips.status, ["APPROVED", "IN_PROGRESS", "OVERDUE"]));

    if (rows.length === 0) return [];

    const tripIds = rows.map((r) => r.tripId);
    const gpsRows = await this.db
      .select({
        tripId: tripGpsLogs.tripId,
        latitude: tripGpsLogs.latitude,
        longitude: tripGpsLogs.longitude,
        recordedAt: tripGpsLogs.recordedAt,
      })
      .from(tripGpsLogs)
      .where(inArray(tripGpsLogs.tripId, tripIds))
      .orderBy(desc(tripGpsLogs.recordedAt), desc(tripGpsLogs.gpsLogId));

    const latestGpsByTrip = new Map<number, HazardLastGpsDto>();
    for (const g of gpsRows) {
      if (!latestGpsByTrip.has(g.tripId)) {
        const lat = Number(g.latitude);
        const lng = Number(g.longitude);
        latestGpsByTrip.set(g.tripId, {
          latitude: lat,
          longitude: lng,
          recordedAt: g.recordedAt.toISOString(),
          googleMapsUrl: buildGoogleMapsLink(lat, lng),
        });
      }
    }

    return rows.map((r) => ({
      tripId: r.tripId,
      tripCode: formatTripCode(r.tripId, r.createdAt),
      vesselId: r.vesselId,
      vesselName: r.vesselName,
      captainId: r.captainId,
      vesselOwnerId: r.vesselOwnerId,
      captainName: r.captainName,
      departurePortName: r.departurePortName,
      portLat: Number(r.portLat),
      portLng: Number(r.portLng),
      targetZoneId: r.targetZoneId,
      targetZoneCode: r.targetZoneCode,
      targetZoneName: r.targetZoneName,
      targetZoneLat: Number(r.targetZoneLat),
      targetZoneLng: Number(r.targetZoneLng),
      lastKnownGps: latestGpsByTrip.get(r.tripId) ?? null,
    }));
  }

  async createHazardEventWithExposures(
    eventInput: CreateHazardEventInput,
    exposures: CreateExposureItemInput[],
  ): Promise<number> {
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(hazardEvents)
        .values({
          hazardType: eventInput.hazardType,
          severity: eventInput.severity,
          source: eventInput.source,
          externalRef: eventInput.externalRef,
          title: eventInput.title,
          description: eventInput.description,
          magnitude:
            eventInput.magnitude !== null
              ? eventInput.magnitude.toFixed(1)
              : null,
          depthKm:
            eventInput.depthKm !== null ? eventInput.depthKm.toFixed(1) : null,
          waveHeightM:
            eventInput.waveHeightM !== null
              ? eventInput.waveHeightM.toFixed(2)
              : null,
          epicenterLat: eventInput.epicenterLat.toFixed(6),
          epicenterLng: eventInput.epicenterLng.toFixed(6),
          radiusKm: eventInput.radiusKm.toFixed(1),
          hasTsunamiPotential: eventInput.hasTsunamiPotential,
          isSimulated: eventInput.isSimulated,
          status: "ACTIVE",
          triggeredBy: eventInput.triggeredBy,
          occurredAt: eventInput.occurredAt,
        })
        .returning({ hazardEventId: hazardEvents.hazardEventId });

      if (exposures.length > 0) {
        await tx.insert(hazardTripExposures).values(
          exposures.map((item) => ({
            hazardEventId: created.hazardEventId,
            tripId: item.tripId,
            distanceKm: item.distanceKm.toFixed(2),
            positionSource: item.positionSource,
            guidanceCode: item.guidanceCode,
            responseStatus: "PENDING" as const,
          })),
        );
      }

      return created.hazardEventId;
    });
  }

  async updateTelegramStatus(
    hazardEventId: number,
    deliveryStatus: "SENT" | "FAILED",
  ): Promise<void> {
    await this.db
      .update(hazardEvents)
      .set({ telegramDeliveryStatus: deliveryStatus })
      .where(eq(hazardEvents.hazardEventId, hazardEventId));
  }

  async upsertExposureResponse(input: {
    hazardEventId: number;
    tripId: number;
    distanceKm: number;
    positionSource: PositionSource;
    guidanceCode: EvacuationGuidanceCode;
    responseStatus: ExposureResponseStatus;
    respondedBy: number;
    respondedAt: Date;
    responseLat: number | null;
    responseLng: number | null;
    responseNotes: string | null;
  }): Promise<void> {
    await this.db
      .insert(hazardTripExposures)
      .values({
        hazardEventId: input.hazardEventId,
        tripId: input.tripId,
        distanceKm: input.distanceKm.toFixed(2),
        positionSource: input.positionSource,
        guidanceCode: input.guidanceCode,
        responseStatus: input.responseStatus,
        respondedBy: input.respondedBy,
        respondedAt: input.respondedAt,
        responseLat:
          input.responseLat !== null ? input.responseLat.toFixed(6) : null,
        responseLng:
          input.responseLng !== null ? input.responseLng.toFixed(6) : null,
        responseNotes: input.responseNotes,
      })
      .onConflictDoUpdate({
        target: [
          hazardTripExposures.hazardEventId,
          hazardTripExposures.tripId,
        ],
        set: {
          responseStatus: input.responseStatus,
          respondedBy: input.respondedBy,
          respondedAt: input.respondedAt,
          responseLat:
            input.responseLat !== null ? input.responseLat.toFixed(6) : null,
          responseLng:
            input.responseLng !== null ? input.responseLng.toFixed(6) : null,
          responseNotes: input.responseNotes,
        },
      });
  }

  async resolveEvent(
    hazardEventId: number,
    resolvedBy: number,
  ): Promise<boolean> {
    const [updated] = await this.db
      .update(hazardEvents)
      .set({
        status: "RESOLVED",
        resolvedBy,
        resolvedAt: new Date(),
      })
      .where(eq(hazardEvents.hazardEventId, hazardEventId))
      .returning({ hazardEventId: hazardEvents.hazardEventId });

    return Boolean(updated);
  }

  async findEventDtoById(hazardEventId: number): Promise<HazardEventDto | null> {
    const rows = await this.db
      .select()
      .from(hazardEvents)
      .where(eq(hazardEvents.hazardEventId, hazardEventId))
      .limit(1);

    if (rows.length === 0) return null;
    const mapped = await this.hydrateEvents(rows);
    return mapped[0] ?? null;
  }

  async listEventDtosByStatus(
    status: "ACTIVE" | "RESOLVED",
    limit: number,
  ): Promise<HazardEventDto[]> {
    const rows = await this.db
      .select()
      .from(hazardEvents)
      .where(eq(hazardEvents.status, status))
      .orderBy(desc(hazardEvents.createdAt), desc(hazardEvents.hazardEventId))
      .limit(limit);

    return this.hydrateEvents(rows);
  }

  async findExposureByTrip(
    hazardEventId: number,
    tripId: number,
  ): Promise<{
    distanceKm: number;
    positionSource: PositionSource;
    guidanceCode: EvacuationGuidanceCode;
  } | null> {
    const [row] = await this.db
      .select({
        distanceKm: hazardTripExposures.distanceKm,
        positionSource: hazardTripExposures.positionSource,
        guidanceCode: hazardTripExposures.guidanceCode,
      })
      .from(hazardTripExposures)
      .where(
        and(
          eq(hazardTripExposures.hazardEventId, hazardEventId),
          eq(hazardTripExposures.tripId, tripId),
        ),
      )
      .limit(1);

    if (!row) return null;
    return {
      distanceKm: Number(row.distanceKm),
      positionSource: row.positionSource,
      guidanceCode: row.guidanceCode,
    };
  }

  private async hydrateEvents(
    eventRows: (typeof hazardEvents.$inferSelect)[],
  ): Promise<HazardEventDto[]> {
    if (eventRows.length === 0) return [];

    const eventIds = eventRows.map((e) => e.hazardEventId);
    const expRows = await this.db
      .select({
        hazardEventId: hazardTripExposures.hazardEventId,
        tripId: hazardTripExposures.tripId,
        tripCreatedAt: trips.createdAt,
        vesselId: vessels.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        captainName: users.fullName,
        departurePortName: ports.portName,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        distanceKm: hazardTripExposures.distanceKm,
        positionSource: hazardTripExposures.positionSource,
        guidanceCode: hazardTripExposures.guidanceCode,
        responseStatus: hazardTripExposures.responseStatus,
        respondedAt: hazardTripExposures.respondedAt,
        respondedBy: hazardTripExposures.respondedBy,
        responseLat: hazardTripExposures.responseLat,
        responseLng: hazardTripExposures.responseLng,
        responseNotes: hazardTripExposures.responseNotes,
      })
      .from(hazardTripExposures)
      .innerJoin(trips, eq(hazardTripExposures.tripId, trips.tripId))
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(inArray(hazardTripExposures.hazardEventId, eventIds));

    const tripIds = Array.from(new Set(expRows.map((e) => e.tripId)));
    const responderIds = Array.from(
      new Set(
        expRows
          .map((e) => e.respondedBy)
          .filter((id): id is number => id !== null),
      ),
    );

    const [gpsRows, responderRows] = await Promise.all([
      tripIds.length > 0
        ? this.db
            .select({
              tripId: tripGpsLogs.tripId,
              latitude: tripGpsLogs.latitude,
              longitude: tripGpsLogs.longitude,
              recordedAt: tripGpsLogs.recordedAt,
            })
            .from(tripGpsLogs)
            .where(inArray(tripGpsLogs.tripId, tripIds))
            .orderBy(desc(tripGpsLogs.recordedAt), desc(tripGpsLogs.gpsLogId))
        : Promise.resolve([]),
      responderIds.length > 0
        ? this.db
            .select({ userId: users.userId, fullName: users.fullName })
            .from(users)
            .where(inArray(users.userId, responderIds))
        : Promise.resolve([]),
    ]);

    const latestGpsByTrip = new Map<number, HazardLastGpsDto>();
    for (const g of gpsRows) {
      if (!latestGpsByTrip.has(g.tripId)) {
        const lat = Number(g.latitude);
        const lng = Number(g.longitude);
        latestGpsByTrip.set(g.tripId, {
          latitude: lat,
          longitude: lng,
          recordedAt: g.recordedAt.toISOString(),
          googleMapsUrl: buildGoogleMapsLink(lat, lng),
        });
      }
    }

    const responderNameById = new Map<number, string>();
    for (const r of responderRows) {
      responderNameById.set(r.userId, r.fullName);
    }

    const nowMs = Date.now();
    const exposuresByEvent = new Map<number, HazardExposureDto[]>();

    for (const exp of expRows) {
      const gps = latestGpsByTrip.get(exp.tripId) ?? null;
      const gpsAgeMs = gps ? nowMs - new Date(gps.recordedAt).getTime() : null;
      const isSignalLost =
        exp.responseStatus === "PENDING" &&
        (gps === null || (gpsAgeMs !== null && gpsAgeMs > SIGNAL_LOST_THRESHOLD_MS));

      const dto: HazardExposureDto = {
        hazardEventId: exp.hazardEventId,
        tripId: exp.tripId,
        tripCode: formatTripCode(exp.tripId, exp.tripCreatedAt),
        vesselId: exp.vesselId,
        vesselName: exp.vesselName,
        captainId: exp.captainId,
        captainName: exp.captainName,
        departurePortName: exp.departurePortName,
        targetZoneCode: exp.targetZoneCode,
        targetZoneName: exp.targetZoneName,
        distanceKm: Number(exp.distanceKm),
        positionSource: exp.positionSource,
        guidanceCode: exp.guidanceCode,
        guidance: getEvacuationGuidanceByCode(exp.guidanceCode),
        responseStatus: exp.responseStatus,
        respondedAt: exp.respondedAt ? exp.respondedAt.toISOString() : null,
        respondedByName: exp.respondedBy
          ? (responderNameById.get(exp.respondedBy) ?? null)
          : null,
        responseLat: exp.responseLat !== null ? Number(exp.responseLat) : null,
        responseLng: exp.responseLng !== null ? Number(exp.responseLng) : null,
        responseNotes: exp.responseNotes ?? null,
        lastKnownGps: gps,
        isSignalLost,
      };

      const list = exposuresByEvent.get(exp.hazardEventId) ?? [];
      list.push(dto);
      exposuresByEvent.set(exp.hazardEventId, list);
    }

    return eventRows.map((ev) => {
      const exposures = (exposuresByEvent.get(ev.hazardEventId) ?? []).sort(
        (a, b) => {
          const priority = { SOS: 0, PENDING: 1, SAFE: 2 } as const;
          const diff = priority[a.responseStatus] - priority[b.responseStatus];
          if (diff !== 0) return diff;
          return a.distanceKm - b.distanceKm;
        },
      );
      const epicenterLat = Number(ev.epicenterLat);
      const epicenterLng = Number(ev.epicenterLng);

      return {
        hazardEventId: ev.hazardEventId,
        hazardType: ev.hazardType,
        severity: ev.severity,
        source: ev.source,
        title: ev.title,
        description: ev.description,
        magnitude: ev.magnitude !== null ? Number(ev.magnitude) : null,
        depthKm: ev.depthKm !== null ? Number(ev.depthKm) : null,
        waveHeightM: ev.waveHeightM !== null ? Number(ev.waveHeightM) : null,
        epicenterLat,
        epicenterLng,
        epicenterMapsUrl: buildGoogleMapsLink(epicenterLat, epicenterLng),
        radiusKm: Number(ev.radiusKm),
        hasTsunamiPotential: ev.hasTsunamiPotential,
        isSimulated: ev.isSimulated,
        status: ev.status,
        telegramDeliveryStatus: ev.telegramDeliveryStatus ?? null,
        occurredAt: ev.occurredAt.toISOString(),
        createdAt: ev.createdAt.toISOString(),
        resolvedAt: ev.resolvedAt ? ev.resolvedAt.toISOString() : null,
        exposures,
        counts: {
          totalAffected: exposures.length,
          safeCount: exposures.filter((e) => e.responseStatus === "SAFE").length,
          sosCount: exposures.filter((e) => e.responseStatus === "SOS").length,
          pendingCount: exposures.filter((e) => e.responseStatus === "PENDING")
            .length,
        },
      };
    });
  }
}
