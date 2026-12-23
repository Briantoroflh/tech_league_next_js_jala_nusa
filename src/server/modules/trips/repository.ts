import {
  and,
  desc,
  eq,
  gte,
  inArray,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  checklistItems,
  fishChecklistMappings,
  fishSpecies,
  fishingZones,
  jobs,
  ports,
  roles,
  telegramNotifications,
  tripCheckins,
  tripChecklists,
  tripGpsLogs,
  trips,
  tripTargetFishes,
  users,
  vessels,
  watchdogAlerts,
  weatherSnapshots,
} from "@/server/db/jalanusa-schema";
import type {
  ActiveTripDto,
  SavedTripDto,
  SaveTripInputDto,
  TripChecklistItemDto,
  TripDetailDto,
  TripGpsPointDto,
  TripListItemDto,
  TripListResponseDto,
  TripOverdueAlertDto,
  TripTelegramLogDto,
  WatchdogTripContextDto,
} from "./contract";
import {
  ACTIVE_TRIP_STATUSES,
  calculateEstimatedNetProfit,
  computeTripProgressPct,
  formatDurationLabel,
  haversineDistanceKm,
  type TripStatus,
} from "./model/trip-model";
import type { ListTripsQueryInput } from "./validation/list-trips-query-validation";

export interface TripActorRecord {
  userId: number;
  fullName: string;
  email: string | null;
  roleCode: "NELAYAN" | "PETUGAS_DERMAGA";
}

function formatTripCode(tripId: number, createdAt: Date): string {
  const year = createdAt.getUTCFullYear();
  return `#JN-${year}-${String(tripId).padStart(3, "0")}`;
}

function classifySafetyStatus(
  waveHeightM: number,
): "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA" {
  if (waveHeightM < 1.2) return "HIJAU_AMAN";
  if (waveHeightM <= 1.8) return "KUNING_WASPADA";
  return "MERAH_BAHAYA";
}

export class TripRepository {
  constructor(private readonly db: Database) {}

  async findActorByEmail(email: string): Promise<TripActorRecord | null> {
    const [row] = await this.db
      .select({
        userId: users.userId,
        fullName: users.fullName,
        email: users.email,
        roleCode: roles.roleCode,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(eq(users.email, email))
      .limit(1);

    if (!row) return null;

    return {
      userId: row.userId,
      fullName: row.fullName,
      email: row.email,
      roleCode:
        row.roleCode === "PETUGAS_DERMAGA" ? "PETUGAS_DERMAGA" : "NELAYAN",
    };
  }

  async createTripWithChecklist(input: SaveTripInputDto): Promise<SavedTripDto> {
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(trips)
        .values({
          vesselId: input.vesselId,
          captainId: input.captainId,
          departurePortId: input.departurePortId,
          targetZoneId: input.targetZoneId,
          fuelLiters: input.fuelLiters.toFixed(2),
          fuelPricePerLiter: input.fuelPricePerLiter.toFixed(2),
          iceKg: input.iceKg.toFixed(2),
          icePricePerKg: input.icePricePerKg.toFixed(2),
          plannedDepartureAt: new Date(input.plannedDepartureAt),
          estimatedReturnAt: new Date(input.estimatedReturnAt),
          estimatedGrossRevenue: input.estimatedGrossRevenue.toFixed(2),
          status: "IN_PROGRESS",
        })
        .returning();

      let fishIds: number[] = [];
      if (input.targetFishNames.length > 0) {
        const matchedFishes = await tx
          .select({ fishId: fishSpecies.fishId })
          .from(fishSpecies)
          .where(inArray(fishSpecies.commonName, input.targetFishNames));
        fishIds = matchedFishes.map((f) => f.fishId);

        if (fishIds.length > 0) {
          await tx
            .insert(tripTargetFishes)
            .values(
              fishIds.map((fishId) => ({
                tripId: created.tripId,
                fishId,
              })),
            )
            .onConflictDoNothing();
        }
      }

      const defaultItems = await tx
        .select({ itemId: checklistItems.itemId })
        .from(checklistItems)
        .where(
          or(
            eq(checklistItems.category, "KESELAMATAN"),
            eq(checklistItems.category, "BEKAL"),
          ),
        );

      const checklistItemIds = new Set<number>(
        defaultItems.map((i) => i.itemId),
      );

      if (fishIds.length > 0) {
        const mappedItems = await tx
          .select({ itemId: fishChecklistMappings.itemId })
          .from(fishChecklistMappings)
          .where(inArray(fishChecklistMappings.fishId, fishIds));

        for (const item of mappedItems) {
          checklistItemIds.add(item.itemId);
        }
      }

      const checklistList = Array.from(checklistItemIds);
      if (checklistList.length > 0) {
        await tx
          .insert(tripChecklists)
          .values(
            checklistList.map((itemId) => ({
              tripId: created.tripId,
              itemId,
              isChecked: false,
            })),
          )
          .onConflictDoNothing();
      }

      return {
        tripId: created.tripId,
        vesselId: created.vesselId,
        captainId: created.captainId,
        departurePortId: created.departurePortId,
        targetZoneId: created.targetZoneId,
        status: created.status,
        fuelLiters: Number(created.fuelLiters),
        iceKg: Number(created.iceKg),
        estimatedGrossRevenue: Number(created.estimatedGrossRevenue),
        plannedDepartureAt: created.plannedDepartureAt.toISOString(),
        estimatedReturnAt: created.estimatedReturnAt.toISOString(),
        checklistCount: checklistList.length,
        targetFishCount: fishIds.length,
        createdAt: created.createdAt.toISOString(),
      };
    });
  }

  async findById(tripId: number): Promise<SavedTripDto | null> {
    const [row] = await this.db
      .select()
      .from(trips)
      .where(eq(trips.tripId, tripId))
      .limit(1);

    if (!row) return null;

    const [targetRows, checklistRows] = await Promise.all([
      this.db
        .select({ fishId: tripTargetFishes.fishId })
        .from(tripTargetFishes)
        .where(eq(tripTargetFishes.tripId, tripId)),
      this.db
        .select({ itemId: tripChecklists.itemId })
        .from(tripChecklists)
        .where(eq(tripChecklists.tripId, tripId)),
    ]);

    return {
      tripId: row.tripId,
      vesselId: row.vesselId,
      captainId: row.captainId,
      departurePortId: row.departurePortId,
      targetZoneId: row.targetZoneId,
      status: row.status,
      fuelLiters: Number(row.fuelLiters),
      iceKg: Number(row.iceKg),
      estimatedGrossRevenue: Number(row.estimatedGrossRevenue),
      plannedDepartureAt: row.plannedDepartureAt.toISOString(),
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
      checklistCount: checklistRows.length,
      targetFishCount: targetRows.length,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async getChecklistForTrip(tripId: number): Promise<TripChecklistItemDto[]> {
    const rows = await this.db
      .select({
        itemId: tripChecklists.itemId,
        itemName: checklistItems.itemName,
        category: checklistItems.category,
        isChecked: tripChecklists.isChecked,
        checkedAt: tripChecklists.checkedAt,
      })
      .from(tripChecklists)
      .innerJoin(checklistItems, eq(tripChecklists.itemId, checklistItems.itemId))
      .where(eq(tripChecklists.tripId, tripId))
      .orderBy(checklistItems.category, checklistItems.itemId);

    return rows.map((row) => ({
      itemId: row.itemId,
      itemName: row.itemName,
      category: row.category,
      isChecked: row.isChecked,
      checkedAt: row.checkedAt ? row.checkedAt.toISOString() : null,
    }));
  }

  async findTripOwnership(tripId: number): Promise<{
    tripId: number;
    captainId: number;
    vesselOwnerId: number;
    vesselName: string;
    targetZoneName: string;
    status: TripStatus;
    estimatedGrossRevenue: number;
    fuelLiters: number;
    fuelPricePerLiter: number;
    iceKg: number;
    icePricePerKg: number;
  } | null> {
    const [row] = await this.db
      .select({
        tripId: trips.tripId,
        captainId: trips.captainId,
        vesselOwnerId: vessels.ownerId,
        vesselName: vessels.vesselName,
        targetZoneName: fishingZones.zoneName,
        status: trips.status,
        estimatedGrossRevenue: trips.estimatedGrossRevenue,
        fuelLiters: trips.fuelLiters,
        fuelPricePerLiter: trips.fuelPricePerLiter,
        iceKg: trips.iceKg,
        icePricePerKg: trips.icePricePerKg,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(eq(trips.tripId, tripId))
      .limit(1);

    if (!row) return null;

    return {
      tripId: row.tripId,
      captainId: row.captainId,
      vesselOwnerId: row.vesselOwnerId,
      vesselName: row.vesselName,
      targetZoneName: row.targetZoneName,
      status: row.status,
      estimatedGrossRevenue: Number(row.estimatedGrossRevenue),
      fuelLiters: Number(row.fuelLiters),
      fuelPricePerLiter: Number(row.fuelPricePerLiter),
      iceKg: Number(row.iceKg),
      icePricePerKg: Number(row.icePricePerKg),
    };
  }

  async findActiveTrip(
    actor: TripActorRecord,
    vesselId?: number,
  ): Promise<ActiveTripDto | null> {
    const conditions: SQL[] = [
      inArray(trips.status, [...ACTIVE_TRIP_STATUSES]),
    ];

    if (vesselId !== undefined) {
      conditions.push(eq(trips.vesselId, vesselId));
    }

    if (actor.roleCode !== "PETUGAS_DERMAGA") {
      conditions.push(
        or(eq(trips.captainId, actor.userId), eq(vessels.ownerId, actor.userId))!,
      );
    }

    const [row] = await this.db
      .select({
        tripId: trips.tripId,
        status: trips.status,
        vesselId: trips.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        captainName: users.fullName,
        departurePortId: trips.departurePortId,
        departurePortName: ports.portName,
        targetZoneId: trips.targetZoneId,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        targetZoneLat: fishingZones.centerLat,
        targetZoneLng: fishingZones.centerLng,
        fuelLiters: trips.fuelLiters,
        fuelPricePerLiter: trips.fuelPricePerLiter,
        iceKg: trips.iceKg,
        icePricePerKg: trips.icePricePerKg,
        estimatedGrossRevenue: trips.estimatedGrossRevenue,
        plannedDepartureAt: trips.plannedDepartureAt,
        estimatedReturnAt: trips.estimatedReturnAt,
        overdueToleranceMinutes: trips.overdueToleranceMinutes,
        createdAt: trips.createdAt,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(and(...conditions))
      .orderBy(
        sql`CASE WHEN ${trips.status} = 'OVERDUE' THEN 0 WHEN ${trips.status} = 'IN_PROGRESS' THEN 1 ELSE 2 END`,
        desc(trips.createdAt),
      )
      .limit(1);

    if (!row) return null;

    const [checklist, targetFishesRows, gpsRows, alertRows, tgRows] =
      await Promise.all([
        this.getChecklistForTrip(row.tripId),
        this.db
          .select({ commonName: fishSpecies.commonName })
          .from(tripTargetFishes)
          .innerJoin(
            fishSpecies,
            eq(tripTargetFishes.fishId, fishSpecies.fishId),
          )
          .where(eq(tripTargetFishes.tripId, row.tripId)),
        this.db
          .select()
          .from(tripGpsLogs)
          .where(eq(tripGpsLogs.tripId, row.tripId))
          .orderBy(desc(tripGpsLogs.recordedAt))
          .limit(1),
        this.db
          .select({
            alertId: watchdogAlerts.alertId,
            resolutionStatus: watchdogAlerts.resolutionStatus,
            isSimulated: watchdogAlerts.isSimulated,
            triggeredAt: watchdogAlerts.triggeredAt,
            waveHeightM: weatherSnapshots.waveHeightM,
            windSpeedKnots: weatherSnapshots.windSpeedKnots,
            verificationNotes: watchdogAlerts.verificationNotes,
          })
          .from(watchdogAlerts)
          .innerJoin(
            weatherSnapshots,
            eq(watchdogAlerts.weatherId, weatherSnapshots.weatherId),
          )
          .where(
            and(
              eq(watchdogAlerts.tripId, row.tripId),
              eq(watchdogAlerts.resolutionStatus, "OPEN"),
            ),
          )
          .orderBy(desc(watchdogAlerts.triggeredAt))
          .limit(1),
        this.db
          .select()
          .from(telegramNotifications)
          .where(eq(telegramNotifications.tripId, row.tripId))
          .orderBy(desc(telegramNotifications.sentAt))
          .limit(20),
      ]);

    const lastKnownGps: TripGpsPointDto | null = gpsRows[0]
      ? {
          gpsLogId: gpsRows[0].gpsLogId,
          latitude: Number(gpsRows[0].latitude),
          longitude: Number(gpsRows[0].longitude),
          recordedAt: gpsRows[0].recordedAt.toISOString(),
        }
      : null;

    const overdueAlert: TripOverdueAlertDto | null = alertRows[0]
      ? {
          alertId: alertRows[0].alertId,
          resolutionStatus: alertRows[0].resolutionStatus,
          isSimulated: alertRows[0].isSimulated,
          triggeredAt: alertRows[0].triggeredAt.toISOString(),
          waveHeightM: Number(alertRows[0].waveHeightM),
          windSpeedKnots: Number(alertRows[0].windSpeedKnots),
          safetyStatus: classifySafetyStatus(Number(alertRows[0].waveHeightM)),
          verificationNotes: alertRows[0].verificationNotes ?? null,
        }
      : null;

    const telegramLogs: TripTelegramLogDto[] = tgRows.map((t) => ({
      notificationId: t.notificationId,
      notificationType: t.notificationType,
      deliveryStatus: t.deliveryStatus,
      externalMessageId: t.externalMessageId ?? null,
      sentAt: t.sentAt.toISOString(),
    }));

    const fuelLiters = Number(row.fuelLiters);
    const fuelPricePerLiter = Number(row.fuelPricePerLiter);
    const iceKg = Number(row.iceKg);
    const icePricePerKg = Number(row.icePricePerKg);
    const estimatedGrossRevenue = Number(row.estimatedGrossRevenue);

    return {
      tripId: row.tripId,
      tripCode: formatTripCode(row.tripId, row.createdAt),
      status: row.status,
      vesselId: row.vesselId,
      vesselName: row.vesselName,
      captainId: row.captainId,
      captainName: row.captainName,
      departurePortId: row.departurePortId,
      departurePortName: row.departurePortName,
      targetZoneId: row.targetZoneId,
      targetZoneCode: row.targetZoneCode,
      targetZoneName: row.targetZoneName,
      targetZoneLat: Number(row.targetZoneLat),
      targetZoneLng: Number(row.targetZoneLng),
      targetFishes: targetFishesRows.map((f) => f.commonName),
      fuelLiters,
      fuelPricePerLiter,
      iceKg,
      icePricePerKg,
      estimatedGrossRevenue,
      estimatedNetProfit: calculateEstimatedNetProfit({
        estimatedGrossRevenue,
        fuelLiters,
        fuelPricePerLiter,
        iceKg,
        icePricePerKg,
      }),
      plannedDepartureAt: row.plannedDepartureAt.toISOString(),
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
      overdueToleranceMinutes: row.overdueToleranceMinutes,
      progressPct: computeTripProgressPct(
        row.status,
        row.plannedDepartureAt,
        row.estimatedReturnAt,
      ),
      checklist,
      lastKnownGps,
      overdueAlert,
      telegramLogs,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async updateChecklistItem(
    tripId: number,
    itemId: number,
    isChecked: boolean,
  ): Promise<number> {
    const updated = await this.db
      .update(tripChecklists)
      .set({
        isChecked,
        checkedAt: isChecked ? new Date() : null,
      })
      .where(
        and(eq(tripChecklists.tripId, tripId), eq(tripChecklists.itemId, itemId)),
      )
      .returning({ itemId: tripChecklists.itemId });

    return updated.length;
  }

  async updateAllChecklistItems(
    tripId: number,
    isChecked: boolean,
  ): Promise<number> {
    const updated = await this.db
      .update(tripChecklists)
      .set({
        isChecked,
        checkedAt: isChecked ? new Date() : null,
      })
      .where(eq(tripChecklists.tripId, tripId))
      .returning({ itemId: tripChecklists.itemId });

    return updated.length;
  }

  async completeTripTransaction(params: {
    tripId: number;
    checkedInByUserId: number;
    actualProfit: number;
    isOfficerOverride: boolean;
  }): Promise<{
    actualReturnAt: Date;
    closedAlertsCount: number;
  }> {
    return this.db.transaction(async (tx) => {
      const now = new Date();

      await tx
        .update(trips)
        .set({ status: "COMPLETED" })
        .where(eq(trips.tripId, params.tripId));

      await tx
        .insert(tripCheckins)
        .values({
          tripId: params.tripId,
          checkedInBy: params.checkedInByUserId,
          actualReturnAt: now,
          actualProfit: params.actualProfit.toFixed(2),
        })
        .onConflictDoUpdate({
          target: tripCheckins.tripId,
          set: {
            checkedInBy: params.checkedInByUserId,
            actualReturnAt: now,
            actualProfit: params.actualProfit.toFixed(2),
          },
        });

      const closedAlerts = await tx
        .update(watchdogAlerts)
        .set({
          resolutionStatus: "VERIFIED_ARRIVED",
          verifiedBy: params.checkedInByUserId,
          verifiedAt: now,
          verificationNotes: params.isOfficerOverride
            ? "Ditutup melalui override check-in Petugas Dermaga."
            : "Ditutup otomatis saat nakhoda melakukan Check-In pulang.",
        })
        .where(
          and(
            eq(watchdogAlerts.tripId, params.tripId),
            eq(watchdogAlerts.resolutionStatus, "OPEN"),
          ),
        )
        .returning({ alertId: watchdogAlerts.alertId });

      await tx.insert(jobs).values({
        jobType: "PROFIT_CALIBRATION",
        tripId: params.tripId,
        triggeredBy: params.checkedInByUserId,
        status: "COMPLETED",
        payload: {
          tripId: params.tripId,
          actualProfit: params.actualProfit,
          isOfficerOverride: params.isOfficerOverride,
        },
        result: {
          calibratedAt: now.toISOString(),
          source: "trip_checkin",
        },
        attemptCount: 1,
        startedAt: now,
        completedAt: now,
      });

      return {
        actualReturnAt: now,
        closedAlertsCount: closedAlerts.length,
      };
    });
  }

  async listTrips(
    actor: TripActorRecord,
    query: ListTripsQueryInput,
  ): Promise<TripListResponseDto> {
    const conditions: SQL[] = [];

    if (actor.roleCode !== "PETUGAS_DERMAGA") {
      conditions.push(
        or(eq(trips.captainId, actor.userId), eq(vessels.ownerId, actor.userId))!,
      );
    }

    if (query.vesselId !== undefined) {
      conditions.push(eq(trips.vesselId, query.vesselId));
    }

    if (query.status !== undefined) {
      conditions.push(eq(trips.status, query.status));
    }

    if (query.range !== "all") {
      const days = Number(query.range);
      const since = new Date(Date.now() - days * 86_400_000);
      conditions.push(gte(trips.createdAt, since));
    }

    if (query.q && query.q.trim().length > 0) {
      const term = `%${query.q.trim().toLowerCase()}%`;
      conditions.push(
        or(
          sql`LOWER(${vessels.vesselName}) LIKE ${term}`,
          sql`LOWER(${fishingZones.zoneCode}) LIKE ${term}`,
          sql`LOWER(${fishingZones.zoneName}) LIKE ${term}`,
          sql`LOWER(${users.fullName}) LIKE ${term}`,
          sql`CAST(${trips.tripId} AS TEXT) LIKE ${term}`,
        )!,
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await this.db
      .select({ total: sql<number>`COUNT(*)::int` })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(whereClause);

    const offset = (query.page - 1) * query.pageSize;

    const rows = await this.db
      .select({
        tripId: trips.tripId,
        status: trips.status,
        vesselId: trips.vesselId,
        vesselName: vessels.vesselName,
        captainName: users.fullName,
        departurePortName: ports.portName,
        departurePortLat: ports.latitude,
        departurePortLng: ports.longitude,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        targetZoneLat: fishingZones.centerLat,
        targetZoneLng: fishingZones.centerLng,
        fuelLiters: trips.fuelLiters,
        fuelPricePerLiter: trips.fuelPricePerLiter,
        iceKg: trips.iceKg,
        icePricePerKg: trips.icePricePerKg,
        estimatedGrossRevenue: trips.estimatedGrossRevenue,
        plannedDepartureAt: trips.plannedDepartureAt,
        estimatedReturnAt: trips.estimatedReturnAt,
        createdAt: trips.createdAt,
        actualProfit: tripCheckins.actualProfit,
        actualReturnAt: tripCheckins.actualReturnAt,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .leftJoin(tripCheckins, eq(trips.tripId, tripCheckins.tripId))
      .where(whereClause)
      .orderBy(desc(trips.createdAt))
      .limit(query.pageSize)
      .offset(offset);

    const tripIds = rows.map((r) => r.tripId);
    const fishMap = new Map<number, string[]>();
    const alertSet = new Set<number>();

    if (tripIds.length > 0) {
      const [fishRows, alertRows] = await Promise.all([
        this.db
          .select({
            tripId: tripTargetFishes.tripId,
            commonName: fishSpecies.commonName,
          })
          .from(tripTargetFishes)
          .innerJoin(
            fishSpecies,
            eq(tripTargetFishes.fishId, fishSpecies.fishId),
          )
          .where(inArray(tripTargetFishes.tripId, tripIds)),
        this.db
          .select({ tripId: watchdogAlerts.tripId })
          .from(watchdogAlerts)
          .where(inArray(watchdogAlerts.tripId, tripIds)),
      ]);

      for (const f of fishRows) {
        const current = fishMap.get(f.tripId) ?? [];
        current.push(f.commonName);
        fishMap.set(f.tripId, current);
      }

      for (const a of alertRows) {
        alertSet.add(a.tripId);
      }
    }

    const items: TripListItemDto[] = rows.map((r) => {
      const fuelLiters = Number(r.fuelLiters);
      const fuelPricePerLiter = Number(r.fuelPricePerLiter);
      const iceKg = Number(r.iceKg);
      const icePricePerKg = Number(r.icePricePerKg);
      const estimatedGrossRevenue = Number(r.estimatedGrossRevenue);
      const endDate = r.actualReturnAt ?? r.estimatedReturnAt;

      return {
        tripId: r.tripId,
        tripCode: formatTripCode(r.tripId, r.createdAt),
        status: r.status,
        vesselId: r.vesselId,
        vesselName: r.vesselName,
        captainName: r.captainName,
        departurePortName: r.departurePortName,
        targetZoneCode: r.targetZoneCode,
        targetZoneName: r.targetZoneName,
        targetFishes: fishMap.get(r.tripId) ?? [],
        fuelLiters,
        iceKg,
        distanceKm: haversineDistanceKm(
          Number(r.departurePortLat),
          Number(r.departurePortLng),
          Number(r.targetZoneLat),
          Number(r.targetZoneLng),
        ),
        durationLabel: formatDurationLabel(r.plannedDepartureAt, endDate),
        estimatedGrossRevenue,
        estimatedNetProfit: calculateEstimatedNetProfit({
          estimatedGrossRevenue,
          fuelLiters,
          fuelPricePerLiter,
          iceKg,
          icePricePerKg,
        }),
        actualProfit: r.actualProfit !== null ? Number(r.actualProfit) : null,
        plannedDepartureAt: r.plannedDepartureAt.toISOString(),
        estimatedReturnAt: r.estimatedReturnAt.toISOString(),
        actualReturnAt: r.actualReturnAt
          ? r.actualReturnAt.toISOString()
          : null,
        hasOverdueAlert: alertSet.has(r.tripId),
        createdAt: r.createdAt.toISOString(),
      };
    });

    const totalItems = Number(total ?? 0);
    const totalPages = Math.max(1, Math.ceil(totalItems / query.pageSize));

    return {
      items,
      pagination: {
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
        totalPages,
      },
    };
  }

  async findTripDetail(
    actor: TripActorRecord,
    tripId: number,
  ): Promise<TripDetailDto | null> {
    const conditions: SQL[] = [eq(trips.tripId, tripId)];

    if (actor.roleCode !== "PETUGAS_DERMAGA") {
      conditions.push(
        or(eq(trips.captainId, actor.userId), eq(vessels.ownerId, actor.userId))!,
      );
    }

    const [row] = await this.db
      .select({
        tripId: trips.tripId,
        status: trips.status,
        vesselId: trips.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        captainName: users.fullName,
        departurePortId: trips.departurePortId,
        departurePortName: ports.portName,
        departurePortLat: ports.latitude,
        departurePortLng: ports.longitude,
        targetZoneId: trips.targetZoneId,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        targetZoneLat: fishingZones.centerLat,
        targetZoneLng: fishingZones.centerLng,
        fuelLiters: trips.fuelLiters,
        fuelPricePerLiter: trips.fuelPricePerLiter,
        iceKg: trips.iceKg,
        icePricePerKg: trips.icePricePerKg,
        estimatedGrossRevenue: trips.estimatedGrossRevenue,
        plannedDepartureAt: trips.plannedDepartureAt,
        estimatedReturnAt: trips.estimatedReturnAt,
        overdueToleranceMinutes: trips.overdueToleranceMinutes,
        createdAt: trips.createdAt,
        actualProfit: tripCheckins.actualProfit,
        actualReturnAt: tripCheckins.actualReturnAt,
        checkedInById: tripCheckins.checkedInBy,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(users, eq(trips.captainId, users.userId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .leftJoin(tripCheckins, eq(trips.tripId, tripCheckins.tripId))
      .where(and(...conditions))
      .limit(1);

    if (!row) return null;

    const [checklist, fishRows, gpsRows, alertRows, tgRows, checkedInByRow] =
      await Promise.all([
        this.getChecklistForTrip(tripId),
        this.db
          .select({ commonName: fishSpecies.commonName })
          .from(tripTargetFishes)
          .innerJoin(
            fishSpecies,
            eq(tripTargetFishes.fishId, fishSpecies.fishId),
          )
          .where(eq(tripTargetFishes.tripId, tripId)),
        this.db
          .select()
          .from(tripGpsLogs)
          .where(eq(tripGpsLogs.tripId, tripId))
          .orderBy(desc(tripGpsLogs.recordedAt)),
        this.db
          .select({
            alertId: watchdogAlerts.alertId,
            resolutionStatus: watchdogAlerts.resolutionStatus,
            isSimulated: watchdogAlerts.isSimulated,
            triggeredAt: watchdogAlerts.triggeredAt,
            waveHeightM: weatherSnapshots.waveHeightM,
            windSpeedKnots: weatherSnapshots.windSpeedKnots,
            verificationNotes: watchdogAlerts.verificationNotes,
          })
          .from(watchdogAlerts)
          .innerJoin(
            weatherSnapshots,
            eq(watchdogAlerts.weatherId, weatherSnapshots.weatherId),
          )
          .where(eq(watchdogAlerts.tripId, tripId))
          .orderBy(desc(watchdogAlerts.triggeredAt)),
        this.db
          .select()
          .from(telegramNotifications)
          .where(eq(telegramNotifications.tripId, tripId))
          .orderBy(desc(telegramNotifications.sentAt)),
        row.checkedInById !== null
          ? this.db
              .select({ fullName: users.fullName })
              .from(users)
              .where(eq(users.userId, row.checkedInById))
              .limit(1)
          : Promise.resolve([]),
      ]);

    const fuelLiters = Number(row.fuelLiters);
    const fuelPricePerLiter = Number(row.fuelPricePerLiter);
    const iceKg = Number(row.iceKg);
    const icePricePerKg = Number(row.icePricePerKg);
    const estimatedGrossRevenue = Number(row.estimatedGrossRevenue);
    const estimatedNetProfit = calculateEstimatedNetProfit({
      estimatedGrossRevenue,
      fuelLiters,
      fuelPricePerLiter,
      iceKg,
      icePricePerKg,
    });
    const actualProfit =
      row.actualProfit !== null ? Number(row.actualProfit) : null;
    const endDate = row.actualReturnAt ?? row.estimatedReturnAt;

    return {
      tripId: row.tripId,
      tripCode: formatTripCode(row.tripId, row.createdAt),
      status: row.status,
      vesselId: row.vesselId,
      vesselName: row.vesselName,
      captainId: row.captainId,
      captainName: row.captainName,
      departurePortId: row.departurePortId,
      departurePortName: row.departurePortName,
      departurePortLat: Number(row.departurePortLat),
      departurePortLng: Number(row.departurePortLng),
      targetZoneId: row.targetZoneId,
      targetZoneCode: row.targetZoneCode,
      targetZoneName: row.targetZoneName,
      targetZoneLat: Number(row.targetZoneLat),
      targetZoneLng: Number(row.targetZoneLng),
      targetFishes: fishRows.map((f) => f.commonName),
      fuelLiters,
      fuelPricePerLiter,
      iceKg,
      icePricePerKg,
      distanceKm: haversineDistanceKm(
        Number(row.departurePortLat),
        Number(row.departurePortLng),
        Number(row.targetZoneLat),
        Number(row.targetZoneLng),
      ),
      durationLabel: formatDurationLabel(row.plannedDepartureAt, endDate),
      estimatedGrossRevenue,
      estimatedNetProfit,
      actualProfit,
      profitDelta:
        actualProfit !== null ? Math.round(actualProfit - estimatedNetProfit) : null,
      plannedDepartureAt: row.plannedDepartureAt.toISOString(),
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
      actualReturnAt: row.actualReturnAt
        ? row.actualReturnAt.toISOString()
        : null,
      checkedInByName: checkedInByRow[0]?.fullName ?? null,
      overdueToleranceMinutes: row.overdueToleranceMinutes,
      checklist,
      gpsLogs: gpsRows.map((g) => ({
        gpsLogId: g.gpsLogId,
        latitude: Number(g.latitude),
        longitude: Number(g.longitude),
        recordedAt: g.recordedAt.toISOString(),
      })),
      overdueAlerts: alertRows.map((a) => ({
        alertId: a.alertId,
        resolutionStatus: a.resolutionStatus,
        isSimulated: a.isSimulated,
        triggeredAt: a.triggeredAt.toISOString(),
        waveHeightM: Number(a.waveHeightM),
        windSpeedKnots: Number(a.windSpeedKnots),
        safetyStatus: classifySafetyStatus(Number(a.waveHeightM)),
        verificationNotes: a.verificationNotes ?? null,
      })),
      telegramLogs: tgRows.map((t) => ({
        notificationId: t.notificationId,
        notificationType: t.notificationType,
        deliveryStatus: t.deliveryStatus,
        externalMessageId: t.externalMessageId ?? null,
        sentAt: t.sentAt.toISOString(),
      })),
      createdAt: row.createdAt.toISOString(),
    };
  }

  async getDashboardMetrics(actor: TripActorRecord) {
    const isOfficer = actor.roleCode === "PETUGAS_DERMAGA";
    const monthStart = new Date();
    monthStart.setUTCDate(1);
    monthStart.setUTCHours(0, 0, 0, 0);

    const tripScope = isOfficer
      ? undefined
      : or(eq(trips.captainId, actor.userId), eq(vessels.ownerId, actor.userId));

    const vesselScope = isOfficer ? undefined : eq(vessels.ownerId, actor.userId);

    const [tripStatsRows, monthProfitRows, vesselCountRows, vesselsAtSeaRows] =
      await Promise.all([
        this.db
          .select({
            status: trips.status,
            count: sql<number>`COUNT(*)::int`,
          })
          .from(trips)
          .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
          .where(tripScope)
          .groupBy(trips.status),
        this.db
          .select({
            estimatedProfit: sql<string>`COALESCE(SUM(${trips.estimatedGrossRevenue} - ((${trips.fuelLiters} * ${trips.fuelPricePerLiter}) + (${trips.iceKg} * ${trips.icePricePerKg}))), 0)::text`,
            actualProfit: sql<string>`COALESCE(SUM(${tripCheckins.actualProfit}), 0)::text`,
          })
          .from(trips)
          .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
          .leftJoin(tripCheckins, eq(trips.tripId, tripCheckins.tripId))
          .where(
            tripScope
              ? and(tripScope, gte(trips.createdAt, monthStart))
              : gte(trips.createdAt, monthStart),
          ),
        this.db
          .select({ count: sql<number>`COUNT(*)::int` })
          .from(vessels)
          .where(vesselScope),
        this.db
          .select({
            count: sql<number>`COUNT(DISTINCT ${trips.vesselId})::int`,
          })
          .from(trips)
          .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
          .where(
            tripScope
              ? and(tripScope, inArray(trips.status, [...ACTIVE_TRIP_STATUSES]))
              : inArray(trips.status, [...ACTIVE_TRIP_STATUSES]),
          ),
      ]);

    const statusCount = new Map<TripStatus, number>();
    let totalTrips = 0;
    for (const r of tripStatsRows) {
      const c = Number(r.count);
      statusCount.set(r.status, c);
      totalTrips += c;
    }

    const completedTrips = statusCount.get("COMPLETED") ?? 0;
    const overdueTrips = statusCount.get("OVERDUE") ?? 0;
    const activeTrips =
      (statusCount.get("APPROVED") ?? 0) +
      (statusCount.get("IN_PROGRESS") ?? 0) +
      overdueTrips;
    const totalVessels = Number(vesselCountRows[0]?.count ?? 0);
    const vesselsAtSea = Number(vesselsAtSeaRows[0]?.count ?? 0);

    return {
      totalTrips,
      completedTrips,
      activeTrips,
      overdueTrips,
      successRatePct:
        totalTrips > 0 ? Math.round((completedTrips / totalTrips) * 100) : 0,
      estimatedProfitThisMonth: Math.round(
        Number(monthProfitRows[0]?.estimatedProfit ?? 0),
      ),
      actualProfitThisMonth: Math.round(
        Number(monthProfitRows[0]?.actualProfit ?? 0),
      ),
      totalVessels,
      vesselsAtSea,
      vesselOccupancyPct:
        totalVessels > 0 ? Math.round((vesselsAtSea / totalVessels) * 100) : 0,
    };
  }

  async findWatchdogTripContext(
    tripId: number,
  ): Promise<WatchdogTripContextDto | null> {
    const [row] = await this.db
      .select({
        tripId: trips.tripId,
        vesselId: trips.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        vesselOwnerId: vessels.ownerId,
        departurePortId: trips.departurePortId,
        portName: ports.portName,
        portLatitude: ports.latitude,
        portLongitude: ports.longitude,
        targetZoneId: trips.targetZoneId,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        status: trips.status,
        estimatedReturnAt: trips.estimatedReturnAt,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(eq(trips.tripId, tripId))
      .limit(1);

    if (!row) return null;

    return {
      tripId: row.tripId,
      vesselId: row.vesselId,
      vesselName: row.vesselName,
      captainId: row.captainId,
      vesselOwnerId: row.vesselOwnerId,
      departurePortId: row.departurePortId,
      portName: row.portName,
      portLatitude: Number(row.portLatitude),
      portLongitude: Number(row.portLongitude),
      targetZoneId: row.targetZoneId,
      targetZoneCode: row.targetZoneCode,
      targetZoneName: row.targetZoneName,
      status: row.status,
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
    };
  }

  async markTripOverdue(tripId: number): Promise<boolean> {
    const [updated] = await this.db
      .update(trips)
      .set({ status: "OVERDUE" })
      .where(
        and(
          eq(trips.tripId, tripId),
          inArray(trips.status, ["APPROVED", "IN_PROGRESS", "OVERDUE"]),
        ),
      )
      .returning({ tripId: trips.tripId });

    return Boolean(updated);
  }

  async closeTripFromWatchdog(tripId: number): Promise<boolean> {
    const [updated] = await this.db
      .update(trips)
      .set({ status: "COMPLETED" })
      .where(
        and(
          eq(trips.tripId, tripId),
          inArray(trips.status, ["APPROVED", "IN_PROGRESS", "OVERDUE"]),
        ),
      )
      .returning({ tripId: trips.tripId });

    return Boolean(updated);
  }

  async listOverdueCandidates(
    graceMinutes: number,
  ): Promise<WatchdogTripContextDto[]> {
    const threshold = new Date(Date.now() - graceMinutes * 60 * 1000);
    const rows = await this.db
      .select({
        tripId: trips.tripId,
        vesselId: trips.vesselId,
        vesselName: vessels.vesselName,
        captainId: trips.captainId,
        vesselOwnerId: vessels.ownerId,
        departurePortId: trips.departurePortId,
        portName: ports.portName,
        portLatitude: ports.latitude,
        portLongitude: ports.longitude,
        targetZoneId: trips.targetZoneId,
        targetZoneCode: fishingZones.zoneCode,
        targetZoneName: fishingZones.zoneName,
        status: trips.status,
        estimatedReturnAt: trips.estimatedReturnAt,
      })
      .from(trips)
      .innerJoin(vessels, eq(trips.vesselId, vessels.vesselId))
      .innerJoin(ports, eq(trips.departurePortId, ports.portId))
      .innerJoin(fishingZones, eq(trips.targetZoneId, fishingZones.zoneId))
      .where(
        and(
          inArray(trips.status, ["APPROVED", "IN_PROGRESS"]),
          sql`${trips.estimatedReturnAt} <= ${threshold}`,
        ),
      );

    return rows.map((row) => ({
      tripId: row.tripId,
      vesselId: row.vesselId,
      vesselName: row.vesselName,
      captainId: row.captainId,
      vesselOwnerId: row.vesselOwnerId,
      departurePortId: row.departurePortId,
      portName: row.portName,
      portLatitude: Number(row.portLatitude),
      portLongitude: Number(row.portLongitude),
      targetZoneId: row.targetZoneId,
      targetZoneCode: row.targetZoneCode,
      targetZoneName: row.targetZoneName,
      status: row.status,
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
    }));
  }
}
