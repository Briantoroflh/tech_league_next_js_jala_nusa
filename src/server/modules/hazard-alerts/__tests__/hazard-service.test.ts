import { describe, expect, it, vi } from "vitest";
import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";
import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type { SafetyWatchdogModuleContract } from "@/server/modules/safety-watchdog/contract";
import type { TripModuleContract } from "@/server/modules/trips/contract";
import type { HazardEventDto } from "../dto/hazard-event-dto";
import { HazardAlertError } from "../model/hazard-error";
import { getEvacuationGuidanceByCode } from "../model/hazard-model";
import type {
  ActiveTripForHazardRecord,
  HazardAlertsRepository,
} from "../repository";
import { HazardAlertsService } from "../service";

function makeSampleEvent(overrides: Partial<HazardEventDto> = {}): HazardEventDto {
  return {
    hazardEventId: 10,
    hazardType: "TSUNAMI_EARTHQUAKE",
    severity: "AWAS",
    source: "SIMULATION",
    title: "SIMULASI: Gempa M7.4 Berpotensi Tsunami",
    description: "Simulasi tsunami.",
    magnitude: 7.4,
    depthKm: 15,
    waveHeightM: null,
    epicenterLat: -7.25,
    epicenterLng: 106.35,
    epicenterMapsUrl: "https://maps.google.com/?q=-7.250000,106.350000",
    radiusKm: 500,
    hasTsunamiPotential: true,
    isSimulated: true,
    status: "ACTIVE",
    telegramDeliveryStatus: "SENT",
    occurredAt: "2026-12-24T09:00:00.000Z",
    createdAt: "2026-12-24T09:00:00.000Z",
    resolvedAt: null,
    exposures: [],
    counts: {
      totalAffected: 1,
      safeCount: 0,
      sosCount: 0,
      pendingCount: 1,
    },
    ...overrides,
  };
}

function makeDeps() {
  const activeTrip: ActiveTripForHazardRecord = {
    tripId: 1,
    tripCode: "#JN-2026-001",
    vesselId: 1,
    vesselName: "KM Bahari 02",
    captainId: 2,
    vesselOwnerId: 2,
    captainName: "Pak Budi",
    departurePortName: "Dermaga Pelabuhanratu",
    portLat: -6.988,
    portLng: 106.544,
    targetZoneId: 1,
    targetZoneCode: "Zona B",
    targetZoneName: "Teluk Timur",
    targetZoneLat: -7.09,
    targetZoneLng: 106.37,
    lastKnownGps: {
      latitude: -7.08,
      longitude: 106.4,
      recordedAt: "2026-12-24T08:50:00.000Z",
      googleMapsUrl: "https://maps.google.com/?q=-7.080000,106.400000",
    },
  };

  const repository = {
    findEventByExternalRef: vi.fn().mockResolvedValue(null),
    listActiveTripsWithPosition: vi.fn().mockResolvedValue([activeTrip]),
    createHazardEventWithExposures: vi.fn().mockResolvedValue(10),
    updateTelegramStatus: vi.fn().mockResolvedValue(undefined),
    upsertExposureResponse: vi.fn().mockResolvedValue(undefined),
    resolveEvent: vi.fn().mockResolvedValue(true),
    findEventDtoById: vi.fn().mockResolvedValue(makeSampleEvent()),
    listEventDtosByStatus: vi.fn().mockResolvedValue([]),
    findExposureByTrip: vi.fn().mockResolvedValue({
      distanceKm: 20,
      positionSource: "LAST_GPS" as const,
      guidanceCode: "MOVE_TO_DEEP_SEA" as const,
    }),
  } as unknown as HazardAlertsRepository;

  const tripModule = {
    resolveActorByEmail: vi.fn().mockResolvedValue({
      userId: 1,
      fullName: "Petugas Posko",
      email: "petugas@jalanusa.id",
      roleCode: "PETUGAS_DERMAGA" as const,
    }),
    getActiveTrip: vi.fn().mockResolvedValue(null),
    getWatchdogTripContext: vi.fn().mockResolvedValue({
      tripId: 1,
      vesselId: 1,
      vesselName: "KM Bahari 02",
      captainId: 2,
      vesselOwnerId: 2,
      departurePortId: 1,
      portName: "Dermaga Pelabuhanratu",
      portLatitude: -6.988,
      portLongitude: 106.544,
      targetZoneId: 1,
      targetZoneCode: "Zona B",
      targetZoneName: "Teluk Timur",
      status: "IN_PROGRESS" as const,
      estimatedReturnAt: "2026-12-24T15:00:00.000Z",
    }),
  } as unknown as TripModuleContract;

  const marineWeatherModule = {
    getZonesWithWeather: vi.fn().mockResolvedValue({
      source: "open-meteo" as const,
      fetchedAt: "2026-12-24T09:00:00.000Z",
      isFallback: false,
      simulateStorm: false,
      zones: [],
    }),
  } as unknown as MarineWeatherModuleContract;

  const notificationModule = {
    sendOverdueAlertNotification: vi.fn().mockResolvedValue({
      notificationId: 99,
      tripId: 1,
      deliveryStatus: "SENT" as const,
      externalMessageId: "sim-1",
      simulated: true,
      errorMessage: null,
      sentAt: "2026-12-24T09:00:00.000Z",
    }),
  } as unknown as NotificationModuleContract;

  const safetyWatchdogModule = {
    recordLastKnownGps: vi.fn().mockResolvedValue({
      tripId: 1,
      savedCount: 1,
      skippedDuplicatesCount: 0,
      zoneState: "ONLINE" as const,
      distanceFromPortKm: 18,
      lastKnownGps: {
        gpsLogId: 50,
        tripId: 1,
        latitude: -7.08,
        longitude: 106.4,
        recordedAt: "2026-12-24T09:00:00.000Z",
        googleMapsUrl: "https://maps.google.com/?q=-7.080000,106.400000",
      },
      savedPoints: [],
    }),
  } as unknown as SafetyWatchdogModuleContract;

  return {
    repository,
    tripModule,
    marineWeatherModule,
    notificationModule,
    safetyWatchdogModule,
  };
}

describe("HazardAlertsService", () => {
  it("rejects simulateHazard for NELAYAN role with 403", async () => {
    const deps = makeDeps();
    vi.mocked(deps.tripModule.resolveActorByEmail).mockResolvedValueOnce({
      userId: 2,
      fullName: "Pak Budi",
      email: "budi@jalanusa.id",
      roleCode: "NELAYAN",
    });

    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    await expect(
      service.simulateHazard("budi@jalanusa.id", {
        hazardType: "TSUNAMI_EARTHQUAKE",
      }),
    ).rejects.toMatchObject({ statusCode: 403, code: "FORBIDDEN" });
  });

  it("creates simulated tsunami hazard with MOVE_TO_DEEP_SEA guidance for offshore vessel and notifies Telegram", async () => {
    const deps = makeDeps();
    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    const created = await service.simulateHazard("petugas@jalanusa.id", {
      hazardType: "TSUNAMI_EARTHQUAKE",
      magnitude: 7.4,
    });

    expect(created.hazardEventId).toBe(10);
    expect(deps.repository.createHazardEventWithExposures).toHaveBeenCalledTimes(
      1,
    );
    const [, exposures] = vi.mocked(
      deps.repository.createHazardEventWithExposures,
    ).mock.calls[0];
    expect(exposures).toHaveLength(1);
    expect(exposures[0].guidanceCode).toBe("MOVE_TO_DEEP_SEA");
    expect(
      deps.notificationModule.sendOverdueAlertNotification,
    ).toHaveBeenCalledTimes(1);
  });

  it("scans BMKG tsunami and extreme wave zones while handling BMKG errors gracefully", async () => {
    const deps = makeDeps();
    vi.mocked(deps.marineWeatherModule.getZonesWithWeather).mockResolvedValue({
      source: "open-meteo",
      fetchedAt: "2026-12-24T09:00:00.000Z",
      isFallback: false,
      simulateStorm: false,
      zones: [
        {
          zoneId: 3,
          zoneCode: "Zona C",
          zoneName: "Laut Selatan",
          centerLat: -7.15,
          centerLng: 106.4,
          waveHeightM: 3.2,
          windSpeedKnots: 22,
          precipitationMm: 2,
          safetyStatus: "MERAH_BAHAYA",
          isSimulated: false,
          weatherId: 1,
          recordedAt: "2026-12-24T09:00:00.000Z",
        },
      ],
    });

    const failingBmkg = vi.fn().mockRejectedValue(new Error("timeout"));
    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
      failingBmkg,
    );

    const res = await service.scanHazards("petugas@jalanusa.id");
    expect(res.bmkgStatus).toBe("UNAVAILABLE");
    expect(res.extremeWaveZonesFound).toBe(1);
    expect(res.createdEventsCount).toBe(1);
  });

  it("records emergency GPS and sends urgent Telegram alert when fisherman responds SOS", async () => {
    const deps = makeDeps();
    vi.mocked(deps.tripModule.resolveActorByEmail).mockResolvedValueOnce({
      userId: 2,
      fullName: "Pak Budi",
      email: "budi@jalanusa.id",
      roleCode: "NELAYAN",
    });

    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    const result = await service.respondToHazard("budi@jalanusa.id", 10, {
      tripId: 1,
      responseStatus: "SOS",
      latitude: -7.08,
      longitude: 106.4,
      notes: "Mesin mati di laut",
    });

    expect(result.responseStatus).toBe("SOS");
    expect(result.gpsRecorded).toBe(true);
    expect(result.telegramNotified).toBe(true);
    expect(deps.safetyWatchdogModule.recordLastKnownGps).toHaveBeenCalledTimes(
      1,
    );
    expect(
      deps.notificationModule.sendOverdueAlertNotification,
    ).toHaveBeenCalledTimes(1);
  });

  it("records SAFE response without triggering SOS Telegram alert", async () => {
    const deps = makeDeps();
    vi.mocked(deps.tripModule.resolveActorByEmail).mockResolvedValueOnce({
      userId: 2,
      fullName: "Pak Budi",
      email: "budi@jalanusa.id",
      roleCode: "NELAYAN",
    });

    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    const result = await service.respondToHazard("budi@jalanusa.id", 10, {
      tripId: 1,
      responseStatus: "SAFE",
      latitude: -7.08,
      longitude: 106.4,
    });

    expect(result.responseStatus).toBe("SAFE");
    expect(result.gpsRecorded).toBe(true);
    expect(result.telegramNotified).toBe(false);
    expect(
      deps.notificationModule.sendOverdueAlertNotification,
    ).not.toHaveBeenCalled();
  });

  it("blocks unrelated fisherman from responding to another vessel's trip", async () => {
    const deps = makeDeps();
    vi.mocked(deps.tripModule.resolveActorByEmail).mockResolvedValueOnce({
      userId: 999,
      fullName: "Nelayan Lain",
      email: "other@jalanusa.id",
      roleCode: "NELAYAN",
    });

    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    await expect(
      service.respondToHazard("other@jalanusa.id", 10, {
        tripId: 1,
        responseStatus: "SAFE",
      }),
    ).rejects.toBeInstanceOf(HazardAlertError);
  });

  it("returns myActiveHazard with guidance for fisherman when active event exists", async () => {
    const deps = makeDeps();
    vi.mocked(deps.tripModule.resolveActorByEmail).mockResolvedValueOnce({
      userId: 2,
      fullName: "Pak Budi",
      email: "budi@jalanusa.id",
      roleCode: "NELAYAN",
    });
    vi.mocked(deps.repository.listEventDtosByStatus).mockResolvedValueOnce([
      makeSampleEvent({
        exposures: [
          {
            hazardEventId: 10,
            tripId: 1,
            tripCode: "#JN-2026-001",
            vesselId: 1,
            vesselName: "KM Bahari 02",
            captainId: 2,
            captainName: "Pak Budi",
            departurePortName: "Dermaga Pelabuhanratu",
            targetZoneCode: "Zona B",
            targetZoneName: "Teluk Timur",
            distanceKm: 19.5,
            positionSource: "LAST_GPS",
            guidanceCode: "MOVE_TO_DEEP_SEA",
            guidance: getEvacuationGuidanceByCode("MOVE_TO_DEEP_SEA"),
            responseStatus: "PENDING",
            respondedAt: null,
            respondedByName: null,
            responseLat: null,
            responseLng: null,
            responseNotes: null,
            lastKnownGps: null,
            isSignalLost: true,
          },
        ],
      }),
    ]);

    const service = new HazardAlertsService(
      deps.repository,
      deps.tripModule,
      deps.marineWeatherModule,
      deps.notificationModule,
      deps.safetyWatchdogModule,
    );

    const dashboard = await service.getActiveHazards("budi@jalanusa.id");
    expect(dashboard.myActiveHazard).not.toBeNull();
    expect(dashboard.myActiveHazard?.guidance.code).toBe("MOVE_TO_DEEP_SEA");
    expect(dashboard.myActiveHazard?.tripId).toBe(1);
  });
});
