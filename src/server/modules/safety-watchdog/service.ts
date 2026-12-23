import type { AgentTraceModuleContract } from "@/server/modules/agent-trace/contract";
import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";
import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type { TripModuleContract } from "@/server/modules/trips/contract";
import type {
  GpsPointDto,
  RecordGpsInput,
  RecordGpsResultDto,
  ResolveAlertInput,
  ResolveAlertResultDto,
  SafetyWatchdogModuleContract,
  ScanOverdueResultDto,
  TriggerWatchdogInput,
  TriggerWatchdogResultDto,
} from "./contract";
import { SafetyWatchdogError } from "./model/safety-watchdog-error";
import {
  ACTIVE_WATCHDOG_TRIP_STATUSES,
  ALERT_COOLDOWN_MS,
  calculateHaversineKm,
  OVERDUE_GRACE_MINUTES,
  type GpsZoneState,
} from "./model/watchdog-model";
import type {
  GpsLogRecord,
  SafetyWatchdogRepository,
} from "./repository";

function toGpsDto(record: GpsLogRecord): GpsPointDto {
  return {
    gpsLogId: record.gpsLogId,
    tripId: record.tripId,
    latitude: record.latitude,
    longitude: record.longitude,
    recordedAt: record.recordedAt.toISOString(),
    googleMapsUrl: record.googleMapsUrl,
  };
}

export class SafetyWatchdogService implements SafetyWatchdogModuleContract {
  private readonly alertCooldowns = new Map<number, number>();

  constructor(
    private readonly repository: SafetyWatchdogRepository,
    private readonly tripModule: TripModuleContract,
    private readonly marineWeatherModule: MarineWeatherModuleContract,
    private readonly notificationModule: NotificationModuleContract,
    private readonly agentTraceModule: AgentTraceModuleContract,
  ) {}

  async recordLastKnownGps(
    userEmail: string,
    tripId: number,
    input: RecordGpsInput,
  ): Promise<RecordGpsResultDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor) {
      throw new SafetyWatchdogError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    const trip = await this.tripModule.getWatchdogTripContext(tripId);
    if (!trip) {
      throw new SafetyWatchdogError(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan.",
      );
    }

    const isOwnerOrCaptain =
      trip.captainId === actor.userId || trip.vesselOwnerId === actor.userId;
    if (actor.roleCode !== "PETUGAS_DERMAGA" && !isOwnerOrCaptain) {
      throw new SafetyWatchdogError(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki akses untuk merekam GPS pelayaran ini.",
      );
    }

    if (
      !ACTIVE_WATCHDOG_TRIP_STATUSES.includes(
        trip.status as (typeof ACTIVE_WATCHDOG_TRIP_STATUSES)[number],
      )
    ) {
      throw new SafetyWatchdogError(
        409,
        "TRIP_NOT_ACTIVE",
        "GPS hanya dapat direkam pada pelayaran yang masih aktif.",
      );
    }

    const rawPoints = "points" in input ? input.points : [input];
    const zoneState: GpsZoneState =
      input.zoneState ?? ("points" in input ? "OFFLINE_SYNC" : "ONLINE");

    const items = rawPoints
      .map((point) => ({
        tripId,
        latitude: point.latitude,
        longitude: point.longitude,
        recordedAt: point.recordedAt ? new Date(point.recordedAt) : new Date(),
      }))
      .sort((a, b) => a.recordedAt.getTime() - b.recordedAt.getTime());

    const { saved, skippedDuplicatesCount } =
      await this.repository.insertGpsLogsWithDedup(items);

    const latestGps =
      (await this.repository.findLatestGpsByTrip(tripId)) ??
      saved[saved.length - 1];

    const distanceFromPortKm = latestGps
      ? calculateHaversineKm(
          trip.portLatitude,
          trip.portLongitude,
          latestGps.latitude,
          latestGps.longitude,
        )
      : null;

    try {
      await this.agentTraceModule.recordTrace({
        sessionId: `watchdog-gps-trip-${tripId}`,
        tripId,
        stepOrder: 1,
        toolName: "record_last_known_gps",
        status: "COMPLETED",
        payloadMetadata: {
          savedCount: saved.length - skippedDuplicatesCount,
          skippedDuplicatesCount,
          zoneState,
          distanceFromPortKm,
          latitude: latestGps?.latitude ?? null,
          longitude: latestGps?.longitude ?? null,
        },
      });
    } catch (err) {
      console.error("Failed to record GPS agent trace:", err);
    }

    return {
      tripId,
      savedCount: saved.length - skippedDuplicatesCount,
      skippedDuplicatesCount,
      zoneState,
      distanceFromPortKm,
      lastKnownGps: toGpsDto(latestGps),
      savedPoints: saved.map(toGpsDto),
    };
  }

  async triggerOverdueWatchdog(
    tripId: number,
    input: TriggerWatchdogInput = { isSimulated: false },
  ): Promise<TriggerWatchdogResultDto> {
    const trip = await this.tripModule.getWatchdogTripContext(tripId);
    if (!trip) {
      throw new SafetyWatchdogError(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan.",
      );
    }

    if (
      !ACTIVE_WATCHDOG_TRIP_STATUSES.includes(
        trip.status as (typeof ACTIVE_WATCHDOG_TRIP_STATUSES)[number],
      )
    ) {
      throw new SafetyWatchdogError(
        409,
        "TRIP_NOT_ACTIVE",
        "Watchdog hanya dapat dipicu pada pelayaran aktif.",
      );
    }

    const isSimulated = Boolean(input.isSimulated);

    if (
      isSimulated &&
      input.overrideLat !== undefined &&
      input.overrideLng !== undefined
    ) {
      await this.repository.insertGpsLogsWithDedup([
        {
          tripId,
          latitude: input.overrideLat,
          longitude: input.overrideLng,
          recordedAt: new Date(),
        },
      ]);
    }

    const cooldownUntil = this.alertCooldowns.get(tripId) ?? 0;
    const isInCooldown = !isSimulated && cooldownUntil > Date.now();
    const existingOpenAlert = isInCooldown
      ? await this.repository.findLatestOpenAlertByTrip(tripId)
      : null;

    const [latestWeather, lastGps] = await Promise.all([
      this.marineWeatherModule.getLatestWeatherByZoneId(
        trip.targetZoneId,
        isSimulated,
      ),
      this.repository.findLatestGpsByTrip(tripId),
    ]);

    const weatherId =
      latestWeather?.weatherId ??
      (await this.repository.findLatestWeatherSnapshotIdByZone(
        trip.targetZoneId,
      ));

    if (!weatherId) {
      throw new SafetyWatchdogError(
        422,
        "WEATHER_SNAPSHOT_NOT_FOUND",
        "Data snapshot cuaca untuk zona pelayaran ini belum tersedia.",
      );
    }

    await this.tripModule.markTripOverdue(tripId);

    const weatherSummary = latestWeather
      ? {
          weatherId,
          waveHeightM: latestWeather.waveHeightM,
          windSpeedKnots: latestWeather.windSpeedKnots,
          safetyStatus: latestWeather.safetyStatus,
        }
      : null;

    if (existingOpenAlert) {
      return {
        alertId: existingOpenAlert.alertId,
        tripId,
        tripStatus: "OVERDUE",
        resolutionStatus: existingOpenAlert.resolutionStatus,
        isSimulated: existingOpenAlert.isSimulated,
        deduplicated: true,
        triggeredAt: existingOpenAlert.triggeredAt.toISOString(),
        weatherSummary,
        lastKnownGps: lastGps ? toGpsDto(lastGps) : null,
        telegramNotification: null,
      };
    }

    const alert = await this.repository.createWatchdogAlert({
      tripId,
      weatherId,
      lastGpsLogId: lastGps?.gpsLogId ?? null,
      isSimulated,
    });

    this.alertCooldowns.set(tripId, Date.now() + ALERT_COOLDOWN_MS);

    const mapsLine = lastGps
      ? `Lokasi terakhir (Last Known GPS): ${lastGps.googleMapsUrl}`
      : "Lokasi terakhir: Belum ada log GPS pesisir yang masuk.";
    const weatherLine = latestWeather
      ? `Cuaca terbaru zona ${trip.targetZoneCode}: ombak ${latestWeather.waveHeightM.toFixed(1)} m, angin ${latestWeather.windSpeedKnots.toFixed(1)} knot (${latestWeather.safetyStatus}).`
      : `Zona ${trip.targetZoneCode} (${trip.targetZoneName}).`;
    const simPrefix = isSimulated ? "[SIMULASI DEMO JURI] " : "";
    const messageText = `${simPrefix}[PERINGATAN OVERDUE JALANUSA] ${trip.vesselName} terlambat pulang dari ${trip.targetZoneName}. ${weatherLine} ${mapsLine} Mohon verifikasi HITL Petugas Dermaga sebelum eskalasi SAR.`;

    let telegramNotification: TriggerWatchdogResultDto["telegramNotification"] =
      null;
    try {
      const sent = await this.notificationModule.sendOverdueAlertNotification({
        tripId,
        messageText,
      });
      telegramNotification = {
        notificationId: sent.notificationId,
        deliveryStatus: sent.deliveryStatus,
        simulated: sent.simulated,
        sentAt: sent.sentAt,
      };
    } catch (err) {
      console.error("Failed to send overdue alert notification:", err);
    }

    try {
      await this.agentTraceModule.recordTrace({
        sessionId: input.sessionId ?? `watchdog-alert-trip-${tripId}`,
        tripId,
        stepOrder: 2,
        toolName: "trigger_overdue_watchdog",
        status: "ALARM_ACTIVE",
        payloadMetadata: {
          alertId: alert.alertId,
          isSimulated,
          weatherId,
          waveHeightM: latestWeather?.waveHeightM ?? null,
          safetyStatus: latestWeather?.safetyStatus ?? null,
          lastGpsLogId: lastGps?.gpsLogId ?? null,
          googleMapsUrl: lastGps?.googleMapsUrl ?? null,
        },
      });
    } catch (err) {
      console.error("Failed to record watchdog agent trace:", err);
    }

    return {
      alertId: alert.alertId,
      tripId,
      tripStatus: "OVERDUE",
      resolutionStatus: alert.resolutionStatus,
      isSimulated,
      deduplicated: false,
      triggeredAt: alert.triggeredAt.toISOString(),
      weatherSummary,
      lastKnownGps: lastGps ? toGpsDto(lastGps) : null,
      telegramNotification,
    };
  }

  async resolveWatchdogAlert(
    userEmail: string,
    alertId: number,
    input: ResolveAlertInput,
  ): Promise<ResolveAlertResultDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor) {
      throw new SafetyWatchdogError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    if (actor.roleCode !== "PETUGAS_DERMAGA") {
      throw new SafetyWatchdogError(
        403,
        "FORBIDDEN",
        "Hanya PETUGAS_DERMAGA yang berwenang memverifikasi peringatan darurat.",
      );
    }

    const existing = await this.repository.findAlertById(alertId);
    if (!existing) {
      throw new SafetyWatchdogError(
        404,
        "ALERT_NOT_FOUND",
        "Peringatan watchdog tidak ditemukan.",
      );
    }

    const verifiedAt = new Date();
    const updated = await this.repository.resolveAlert({
      alertId,
      resolutionStatus: input.resolutionStatus,
      verifiedBy: actor.userId,
      verifiedAt,
      verificationNotes: input.verificationNotes?.trim() || null,
    });

    if (!updated) {
      throw new SafetyWatchdogError(
        404,
        "ALERT_NOT_FOUND",
        "Peringatan watchdog tidak ditemukan.",
      );
    }

    let tripStatus: "COMPLETED" | "OVERDUE" = "OVERDUE";
    if (input.resolutionStatus === "VERIFIED_ARRIVED") {
      await this.tripModule.closeTripFromWatchdog(updated.tripId);
      this.alertCooldowns.delete(updated.tripId);
      tripStatus = "COMPLETED";
    }

    try {
      await this.agentTraceModule.recordTrace({
        sessionId: `watchdog-alert-trip-${updated.tripId}`,
        tripId: updated.tripId,
        stepOrder: 3,
        toolName: "resolve_watchdog_alert",
        status:
          input.resolutionStatus === "VERIFIED_ARRIVED"
            ? "COMPLETED"
            : "ALARM_ACTIVE",
        payloadMetadata: {
          alertId: updated.alertId,
          resolutionStatus: input.resolutionStatus,
          verifiedByUserId: actor.userId,
          verifiedByName: actor.fullName,
          verificationNotes: updated.verificationNotes,
        },
      });
    } catch (err) {
      console.error("Failed to record resolve watchdog agent trace:", err);
    }

    return {
      alertId: updated.alertId,
      tripId: updated.tripId,
      resolutionStatus: input.resolutionStatus,
      tripStatus,
      verifiedByUserId: actor.userId,
      verifiedByName: actor.fullName,
      verifiedAt: verifiedAt.toISOString(),
      verificationNotes: updated.verificationNotes,
    };
  }

  async scanOverdueTrips(
    graceMinutes: number = OVERDUE_GRACE_MINUTES,
  ): Promise<ScanOverdueResultDto> {
    const candidates =
      await this.tripModule.listOverdueCandidates(graceMinutes);

    let triggeredCount = 0;
    let deduplicatedCount = 0;
    let errorsCount = 0;
    const triggeredTripIds: number[] = [];

    for (const candidate of candidates) {
      try {
        const result = await this.triggerOverdueWatchdog(candidate.tripId, {
          isSimulated: false,
        });
        if (result.deduplicated) {
          deduplicatedCount += 1;
        } else {
          triggeredCount += 1;
          triggeredTripIds.push(candidate.tripId);
        }
      } catch (err) {
        errorsCount += 1;
        console.error(
          `Watchdog scan failed for trip ${candidate.tripId}:`,
          err,
        );
      }
    }

    return {
      scannedAt: new Date().toISOString(),
      graceMinutes,
      candidatesCount: candidates.length,
      triggeredCount,
      deduplicatedCount,
      errorsCount,
      triggeredTripIds,
    };
  }
}
