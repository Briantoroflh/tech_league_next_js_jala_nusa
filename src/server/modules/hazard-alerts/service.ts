import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";
import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type { SafetyWatchdogModuleContract } from "@/server/modules/safety-watchdog/contract";
import type { TripModuleContract } from "@/server/modules/trips/contract";
import type {
  HazardAlertsModuleContract,
  HazardDashboardDto,
  HazardEventDto,
  MyActiveHazardDto,
  RespondHazardInput,
  RespondHazardResultDto,
  ScanHazardsResultDto,
  SimulateHazardInput,
} from "./contract";
import { HazardAlertError } from "./model/hazard-error";
import {
  BMKG_AUTOGEMPA_URL,
  buildGoogleMapsLink,
  calculateHaversineKm,
  calculateHazardRadiusKm,
  classifyEarthquakeSeverity,
  classifyExtremeWaveSeverity,
  DEFAULT_EXTREME_WAVE_RADIUS_KM,
  determineEvacuationGuidance,
  EXTREME_WAVE_THRESHOLD_M,
  parseBmkgAutoGempa,
  type HazardType,
} from "./model/hazard-model";
import type {
  ActiveTripForHazardRecord,
  CreateExposureItemInput,
  HazardAlertsRepository,
} from "./repository";

async function defaultFetchBmkg(): Promise<unknown> {
  const res = await fetch(BMKG_AUTOGEMPA_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`BMKG API HTTP ${res.status}`);
  }
  return res.json();
}

export class HazardAlertsService implements HazardAlertsModuleContract {
  constructor(
    private readonly repository: HazardAlertsRepository,
    private readonly tripModule: TripModuleContract,
    private readonly marineWeatherModule: MarineWeatherModuleContract,
    private readonly notificationModule: NotificationModuleContract,
    private readonly safetyWatchdogModule: SafetyWatchdogModuleContract,
    private readonly bmkgFetcher: () => Promise<unknown> = defaultFetchBmkg,
  ) {}

  private computeExposures(
    activeTrips: ActiveTripForHazardRecord[],
    params: {
      hazardType: HazardType;
      epicenterLat: number;
      epicenterLng: number;
      radiusKm: number;
      includeAllActiveTrips?: boolean;
    },
  ): CreateExposureItemInput[] {
    const result: CreateExposureItemInput[] = [];

    for (const trip of activeTrips) {
      const posLat = trip.lastKnownGps
        ? trip.lastKnownGps.latitude
        : trip.targetZoneLat;
      const posLng = trip.lastKnownGps
        ? trip.lastKnownGps.longitude
        : trip.targetZoneLng;
      const positionSource = trip.lastKnownGps ? "LAST_GPS" : "TARGET_ZONE";

      const distanceFromEpicenterKm = calculateHaversineKm(
        params.epicenterLat,
        params.epicenterLng,
        posLat,
        posLng,
      );

      if (
        !params.includeAllActiveTrips &&
        distanceFromEpicenterKm > params.radiusKm
      ) {
        continue;
      }

      const distanceFromPortKm = calculateHaversineKm(
        trip.portLat,
        trip.portLng,
        posLat,
        posLng,
      );
      const guidance = determineEvacuationGuidance({
        hazardType: params.hazardType,
        distanceFromPortKm,
      });

      result.push({
        tripId: trip.tripId,
        distanceKm: distanceFromEpicenterKm,
        positionSource,
        guidanceCode: guidance.code,
      });
    }

    return result;
  }

  private async notifyPoskoForHazard(
    event: HazardEventDto,
    primaryTripId: number | null,
  ): Promise<void> {
    if (!primaryTripId) return;
    const simPrefix = event.isSimulated ? "[SIMULASI DEMO] " : "";
    const messageText = `${simPrefix}[PERINGATAN BENCANA LAUT - ${event.severity}] ${event.title}. ${event.description} Kapal terdampak: ${event.counts.totalAffected} armada aktif. Lokasi pusat: ${event.epicenterMapsUrl}. Mohon Posko memantau status 'Saya Aman' / 'SOS' dan GPS terakhir seluruh kapal.`;

    try {
      const sent = await this.notificationModule.sendOverdueAlertNotification({
        tripId: primaryTripId,
        messageText,
      });
      await this.repository.updateTelegramStatus(
        event.hazardEventId,
        sent.deliveryStatus,
      );
    } catch (err) {
      console.error("Failed to send hazard Telegram notification:", err);
      await this.repository.updateTelegramStatus(event.hazardEventId, "FAILED");
    }
  }

  async getActiveHazards(userEmail: string): Promise<HazardDashboardDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor) {
      throw new HazardAlertError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    const [activeEvents, recentResolvedEvents, myActiveTrip] = await Promise.all([
      this.repository.listEventDtosByStatus("ACTIVE", 10),
      actor.roleCode === "PETUGAS_DERMAGA"
        ? this.repository.listEventDtosByStatus("RESOLVED", 10)
        : Promise.resolve([]),
      this.tripModule.getActiveTrip(userEmail),
    ]);

    let myActiveHazard: MyActiveHazardDto | null = null;
    if (activeEvents.length > 0) {
      const primaryEvent = activeEvents[0];
      const matchedExposure = myActiveTrip
        ? primaryEvent.exposures.find((e) => e.tripId === myActiveTrip.tripId) ??
          null
        : primaryEvent.exposures.find((e) => e.captainId === actor.userId) ??
          null;

      const { exposures: _e, counts: _c, ...eventSummary } = primaryEvent;
      void _e;
      void _c;

      if (matchedExposure) {
        myActiveHazard = {
          event: eventSummary,
          tripId: matchedExposure.tripId,
          tripCode: matchedExposure.tripCode,
          vesselName: matchedExposure.vesselName,
          distanceKm: matchedExposure.distanceKm,
          guidance: matchedExposure.guidance,
          responseStatus: matchedExposure.responseStatus,
          respondedAt: matchedExposure.respondedAt,
          lastKnownGps: matchedExposure.lastKnownGps,
        };
      } else {
        const defaultGuidance = determineEvacuationGuidance({
          hazardType: primaryEvent.hazardType,
          distanceFromPortKm: myActiveTrip ? 8 : 0,
        });
        myActiveHazard = {
          event: eventSummary,
          tripId: myActiveTrip?.tripId ?? null,
          tripCode: myActiveTrip?.tripCode ?? null,
          vesselName: myActiveTrip?.vesselName ?? null,
          distanceKm: null,
          guidance: defaultGuidance,
          responseStatus: null,
          respondedAt: null,
          lastKnownGps: myActiveTrip?.lastKnownGps
            ? {
                latitude: myActiveTrip.lastKnownGps.latitude,
                longitude: myActiveTrip.lastKnownGps.longitude,
                recordedAt: myActiveTrip.lastKnownGps.recordedAt,
                googleMapsUrl: buildGoogleMapsLink(
                  myActiveTrip.lastKnownGps.latitude,
                  myActiveTrip.lastKnownGps.longitude,
                ),
              }
            : null,
        };
      }
    }

    return {
      activeEvents,
      recentResolvedEvents,
      myActiveHazard,
      checkedAt: new Date().toISOString(),
    };
  }

  async scanHazards(userEmail?: string): Promise<ScanHazardsResultDto> {
    let triggeredBy: number | null = null;
    if (userEmail) {
      const actor = await this.tripModule.resolveActorByEmail(userEmail);
      if (!actor || actor.roleCode !== "PETUGAS_DERMAGA") {
        throw new HazardAlertError(
          403,
          "FORBIDDEN",
          "Hanya PETUGAS_DERMAGA yang berwenang menjalankan pemindaian bencana laut.",
        );
      }
      triggeredBy = actor.userId;
    }

    const activeTrips = await this.repository.listActiveTripsWithPosition();
    const createdEvents: HazardEventDto[] = [];

    // 1. Cek feed gempa BMKG
    let bmkgStatus: "OK" | "NO_HAZARD" | "UNAVAILABLE" = "NO_HAZARD";
    let bmkgMessage = "Tidak ada gempa laut signifikan dari BMKG.";

    try {
      const rawBmkg = await this.bmkgFetcher();
      const parsed = parseBmkgAutoGempa(rawBmkg);
      if (parsed) {
        const radiusKm = calculateHazardRadiusKm(
          parsed.magnitude,
          parsed.hasTsunamiPotential,
        );
        if (radiusKm > 0) {
          bmkgStatus = "OK";
          bmkgMessage = `${parsed.title} (radius bahaya ${radiusKm} km).`;
          const existingId = await this.repository.findEventByExternalRef(
            parsed.externalRef,
          );
          if (!existingId) {
            const hazardType: HazardType = parsed.hasTsunamiPotential
              ? "TSUNAMI_EARTHQUAKE"
              : "EARTHQUAKE";
            const exposures = this.computeExposures(activeTrips, {
              hazardType,
              epicenterLat: parsed.epicenterLat,
              epicenterLng: parsed.epicenterLng,
              radiusKm,
            });
            const eventId =
              await this.repository.createHazardEventWithExposures(
                {
                  hazardType,
                  severity: classifyEarthquakeSeverity(
                    parsed.magnitude,
                    parsed.hasTsunamiPotential,
                  ),
                  source: "BMKG",
                  externalRef: parsed.externalRef,
                  title: parsed.title,
                  description: parsed.description,
                  magnitude: parsed.magnitude,
                  depthKm: parsed.depthKm,
                  waveHeightM: null,
                  epicenterLat: parsed.epicenterLat,
                  epicenterLng: parsed.epicenterLng,
                  radiusKm,
                  hasTsunamiPotential: parsed.hasTsunamiPotential,
                  isSimulated: false,
                  triggeredBy,
                  occurredAt: parsed.occurredAt,
                },
                exposures,
              );

            const created = await this.repository.findEventDtoById(eventId);
            if (created) {
              await this.notifyPoskoForHazard(
                created,
                exposures[0]?.tripId ?? activeTrips[0]?.tripId ?? null,
              );
              const refreshed = await this.repository.findEventDtoById(eventId);
              if (refreshed) createdEvents.push(refreshed);
            }
          }
        } else {
          bmkgStatus = "NO_HAZARD";
          bmkgMessage = `Gempa terbaru BMKG M${parsed.magnitude.toFixed(1)} di bawah ambang bahaya laut.`;
        }
      }
    } catch (err) {
      bmkgStatus = "UNAVAILABLE";
      bmkgMessage =
        err instanceof Error
          ? `Feed BMKG tidak dapat dijangkau (${err.message}).`
          : "Feed BMKG tidak dapat dijangkau.";
    }

    // 2. Cek gelombang ekstrem dari data cuaca laut (>= 2.5m)
    let extremeWaveZonesFound = 0;
    try {
      const weather = await this.marineWeatherModule.getZonesWithWeather();
      const extremeZones = weather.zones.filter(
        (z) => z.waveHeightM >= EXTREME_WAVE_THRESHOLD_M,
      );
      extremeWaveZonesFound = extremeZones.length;

      const timeBucket = Math.floor(Date.now() / (3 * 60 * 60 * 1000));
      for (const zone of extremeZones) {
        const externalRef = `wave:zone-${zone.zoneId}:bucket-${timeBucket}`;
        const existingId =
          await this.repository.findEventByExternalRef(externalRef);
        if (existingId) continue;

        const exposures = this.computeExposures(activeTrips, {
          hazardType: "EXTREME_WAVE",
          epicenterLat: zone.centerLat,
          epicenterLng: zone.centerLng,
          radiusKm: DEFAULT_EXTREME_WAVE_RADIUS_KM,
        });

        const eventId = await this.repository.createHazardEventWithExposures(
          {
            hazardType: "EXTREME_WAVE",
            severity: classifyExtremeWaveSeverity(zone.waveHeightM),
            source: "MARINE_WEATHER",
            externalRef,
            title: `Gelombang Ekstrem ${zone.waveHeightM.toFixed(1)} m — ${zone.zoneCode} (${zone.zoneName})`,
            description: `Tinggi gelombang terpantau ${zone.waveHeightM.toFixed(1)} m dengan angin ${zone.windSpeedKnots.toFixed(1)} knot di ${zone.zoneName}. Berbahaya bagi kapal nelayan kecil.`,
            magnitude: null,
            depthKm: null,
            waveHeightM: zone.waveHeightM,
            epicenterLat: zone.centerLat,
            epicenterLng: zone.centerLng,
            radiusKm: DEFAULT_EXTREME_WAVE_RADIUS_KM,
            hasTsunamiPotential: false,
            isSimulated: zone.isSimulated,
            triggeredBy,
            occurredAt: new Date(zone.recordedAt),
          },
          exposures,
        );

        const created = await this.repository.findEventDtoById(eventId);
        if (created) {
          await this.notifyPoskoForHazard(
            created,
            exposures[0]?.tripId ?? activeTrips[0]?.tripId ?? null,
          );
          const refreshed = await this.repository.findEventDtoById(eventId);
          if (refreshed) createdEvents.push(refreshed);
        }
      }
    } catch (err) {
      console.error("Failed scanning extreme marine weather:", err);
    }

    return {
      scannedAt: new Date().toISOString(),
      bmkgStatus,
      bmkgMessage,
      extremeWaveZonesFound,
      createdEventsCount: createdEvents.length,
      createdEvents,
    };
  }

  async simulateHazard(
    userEmail: string,
    input: SimulateHazardInput,
  ): Promise<HazardEventDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor || actor.roleCode !== "PETUGAS_DERMAGA") {
      throw new HazardAlertError(
        403,
        "FORBIDDEN",
        "Hanya PETUGAS_DERMAGA yang dapat memicu simulasi bencana laut.",
      );
    }

    const activeTrips = await this.repository.listActiveTripsWithPosition();
    const isTsunami = input.hazardType === "TSUNAMI_EARTHQUAKE";
    const magnitude = isTsunami ? (input.magnitude ?? 7.4) : null;
    const depthKm = isTsunami ? (input.depthKm ?? 15) : null;
    const waveHeightM = isTsunami ? null : (input.waveHeightM ?? 3.4);
    const epicenterLat = input.epicenterLat ?? (isTsunami ? -7.25 : -7.1);
    const epicenterLng = input.epicenterLng ?? (isTsunami ? 106.35 : 106.42);
    const radiusKm = isTsunami
      ? calculateHazardRadiusKm(magnitude ?? 7.4, true)
      : DEFAULT_EXTREME_WAVE_RADIUS_KM;

    const title =
      input.title ??
      (isTsunami
        ? `SIMULASI: Gempa M${(magnitude ?? 7.4).toFixed(1)} Berpotensi Tsunami — Selatan Sukabumi`
        : `SIMULASI: Gelombang Ekstrem ${(waveHeightM ?? 3.4).toFixed(1)} m — Perairan Pelabuhanratu`);

    const description =
      input.description ??
      (isTsunami
        ? `Simulasi peringatan dini gempa laut M${(magnitude ?? 7.4).toFixed(1)}, kedalaman ${depthKm} km, berpotensi tsunami. Kapal di laut lepas agar bertahan di laut dalam dan tidak masuk muara.`
        : `Simulasi gelombang ekstrem ${(waveHeightM ?? 3.4).toFixed(1)} m. Hentikan penangkapan ikan dan segera menuju perairan terlindung.`);

    const exposures = this.computeExposures(activeTrips, {
      hazardType: input.hazardType,
      epicenterLat,
      epicenterLng,
      radiusKm,
      includeAllActiveTrips: true,
    });

    const eventId = await this.repository.createHazardEventWithExposures(
      {
        hazardType: input.hazardType,
        severity: isTsunami
          ? classifyEarthquakeSeverity(magnitude ?? 7.4, true)
          : classifyExtremeWaveSeverity(waveHeightM ?? 3.4),
        source: "SIMULATION",
        externalRef: null,
        title,
        description,
        magnitude,
        depthKm,
        waveHeightM,
        epicenterLat,
        epicenterLng,
        radiusKm,
        hasTsunamiPotential: isTsunami,
        isSimulated: true,
        triggeredBy: actor.userId,
        occurredAt: new Date(),
      },
      exposures,
    );

    const created = await this.repository.findEventDtoById(eventId);
    if (!created) {
      throw new HazardAlertError(
        500,
        "HAZARD_CREATE_FAILED",
        "Gagal memuat data simulasi bencana yang baru dibuat.",
      );
    }

    await this.notifyPoskoForHazard(
      created,
      exposures[0]?.tripId ?? activeTrips[0]?.tripId ?? null,
    );

    return (await this.repository.findEventDtoById(eventId)) ?? created;
  }

  async respondToHazard(
    userEmail: string,
    hazardEventId: number,
    input: RespondHazardInput,
  ): Promise<RespondHazardResultDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor) {
      throw new HazardAlertError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    const event = await this.repository.findEventDtoById(hazardEventId);
    if (!event) {
      throw new HazardAlertError(
        404,
        "HAZARD_NOT_FOUND",
        "Peringatan bencana tidak ditemukan.",
      );
    }

    const trip = await this.tripModule.getWatchdogTripContext(input.tripId);
    if (!trip) {
      throw new HazardAlertError(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan.",
      );
    }

    const isOwnerOrCaptain =
      trip.captainId === actor.userId || trip.vesselOwnerId === actor.userId;
    if (actor.roleCode !== "PETUGAS_DERMAGA" && !isOwnerOrCaptain) {
      throw new HazardAlertError(
        403,
        "FORBIDDEN",
        "Anda tidak berwenang melapor status untuk pelayaran kapal ini.",
      );
    }

    let gpsRecorded = false;
    const latestLat = input.latitude ?? null;
    const latestLng = input.longitude ?? null;

    if (input.latitude !== undefined && input.longitude !== undefined) {
      try {
        await this.safetyWatchdogModule.recordLastKnownGps(
          userEmail,
          input.tripId,
          {
            latitude: input.latitude,
            longitude: input.longitude,
            recordedAt: new Date().toISOString(),
            zoneState: "ONLINE",
          },
        );
        gpsRecorded = true;
      } catch (err) {
        console.error("Failed recording emergency GPS during hazard response:", err);
      }
    }

    const existingExp = await this.repository.findExposureByTrip(
      hazardEventId,
      input.tripId,
    );

    const distanceFromEpicenterKm =
      latestLat !== null && latestLng !== null
        ? calculateHaversineKm(
            event.epicenterLat,
            event.epicenterLng,
            latestLat,
            latestLng,
          )
        : (existingExp?.distanceKm ?? 0);

    const distanceFromPortKm =
      latestLat !== null && latestLng !== null
        ? calculateHaversineKm(
            trip.portLatitude,
            trip.portLongitude,
            latestLat,
            latestLng,
          )
        : 5;

    const guidanceCode =
      existingExp?.guidanceCode ??
      determineEvacuationGuidance({
        hazardType: event.hazardType,
        distanceFromPortKm,
      }).code;

    const respondedAt = new Date();
    await this.repository.upsertExposureResponse({
      hazardEventId,
      tripId: input.tripId,
      distanceKm: distanceFromEpicenterKm,
      positionSource:
        latestLat !== null && latestLng !== null
          ? "LAST_GPS"
          : (existingExp?.positionSource ?? "TARGET_ZONE"),
      guidanceCode,
      responseStatus: input.responseStatus,
      respondedBy: actor.userId,
      respondedAt,
      responseLat: latestLat,
      responseLng: latestLng,
      responseNotes: input.notes?.trim() || null,
    });

    let telegramNotified = false;
    if (input.responseStatus === "SOS") {
      const mapsText =
        latestLat !== null && latestLng !== null
          ? `GPS Terakhir: ${buildGoogleMapsLink(latestLat, latestLng)}`
          : "GPS terakhir belum terkirim (cek riwayat GPS kapal di Dashboard Posko).";
      const notesText = input.notes?.trim()
        ? ` Catatan: ${input.notes.trim()}.`
        : "";
      const simPrefix = event.isSimulated ? "[SIMULASI DEMO] " : "";
      try {
        await this.notificationModule.sendOverdueAlertNotification({
          tripId: input.tripId,
          messageText: `${simPrefix}[SOS DARURAT BENCANA] ${trip.vesselName} (pelapor: ${actor.fullName}) menekan tombol SOS saat ${event.title}! ${mapsText}.${notesText} Segera lakukan koordinasi penyelamatan SAR!`,
        });
        telegramNotified = true;
      } catch (err) {
        console.error("Failed sending SOS Telegram alert:", err);
      }
    }

    return {
      hazardEventId,
      tripId: input.tripId,
      responseStatus: input.responseStatus,
      respondedAt: respondedAt.toISOString(),
      respondedByName: actor.fullName,
      gpsRecorded,
      telegramNotified,
    };
  }

  async resolveHazard(
    userEmail: string,
    hazardEventId: number,
  ): Promise<HazardEventDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor || actor.roleCode !== "PETUGAS_DERMAGA") {
      throw new HazardAlertError(
        403,
        "FORBIDDEN",
        "Hanya PETUGAS_DERMAGA yang berwenang mencabut status peringatan bencana.",
      );
    }

    const updated = await this.repository.resolveEvent(
      hazardEventId,
      actor.userId,
    );
    if (!updated) {
      throw new HazardAlertError(
        404,
        "HAZARD_NOT_FOUND",
        "Peringatan bencana tidak ditemukan.",
      );
    }

    const event = await this.repository.findEventDtoById(hazardEventId);
    if (!event) {
      throw new HazardAlertError(
        404,
        "HAZARD_NOT_FOUND",
        "Peringatan bencana tidak ditemukan.",
      );
    }
    return event;
  }
}
