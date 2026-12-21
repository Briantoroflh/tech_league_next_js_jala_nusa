import "server-only";

import type { MarketSyncModuleContract } from "@/server/modules/market-sync/contract";
import type {
  GetZonesWithWeatherOptions,
  IntegrationHealthState,
  IntegrationStatusDto,
  MarineWeatherModuleContract,
  SystemStatusResponseDto,
  WeatherDataSource,
  ZonesWeatherResponseDto,
  ZoneWeatherDto,
} from "./contract";
import {
  CIRCUIT_BREAKER_COOLDOWN_MS,
  CIRCUIT_BREAKER_FAILURE_THRESHOLD,
  classifySafetyStatus,
  DB_SNAPSHOT_THROTTLE_MS,
  getSimulatedStormReading,
  getSyntheticSafeReading,
  isStormSimulationTargetZone,
  WEATHER_CACHE_TTL_MS,
} from "./model/marine-weather-model";
import { fetchOpenMeteoBatch } from "./model/open-meteo-client";
import type {
  MarineWeatherRepository,
  ZoneRow,
  ZoneWeatherViewRow,
} from "./repository";

interface CachedWeatherEntry {
  expiresAt: number;
  latencyMs: number | null;
  value: ZonesWeatherResponseDto;
}

function toZoneWeatherDto(
  zone: ZoneRow,
  snapshot: ZoneWeatherViewRow,
): ZoneWeatherDto {
  return {
    zoneId: zone.zoneId,
    zoneCode: zone.zoneCode,
    zoneName: zone.zoneName,
    centerLat: Number(zone.centerLat),
    centerLng: Number(zone.centerLng),
    waveHeightM: Number(snapshot.waveHeightM),
    windSpeedKnots: Number(snapshot.windSpeedKnots),
    precipitationMm: Number(snapshot.precipitationMm),
    safetyStatus: snapshot.safetyStatus,
    isSimulated: snapshot.isSimulated,
    weatherId: snapshot.weatherId,
    recordedAt: snapshot.recordedAt.toISOString(),
  };
}

function toSyntheticZoneWeatherDto(
  zone: ZoneRow,
  zoneIndex: number,
  nowIso: string,
): ZoneWeatherDto {
  const reading = getSyntheticSafeReading(zoneIndex);
  return {
    zoneId: zone.zoneId,
    zoneCode: zone.zoneCode,
    zoneName: zone.zoneName,
    centerLat: Number(zone.centerLat),
    centerLng: Number(zone.centerLng),
    waveHeightM: reading.waveHeightM,
    windSpeedKnots: reading.windSpeedKnots,
    precipitationMm: reading.precipitationMm,
    safetyStatus: classifySafetyStatus(reading.waveHeightM),
    isSimulated: false,
    weatherId: null,
    recordedAt: nowIso,
  };
}

function applyStormSimulation(
  base: ZonesWeatherResponseDto,
): ZonesWeatherResponseDto {
  const nowIso = new Date().toISOString();
  const zones = base.zones.map((zone, index) => {
    if (!isStormSimulationTargetZone(zone.zoneCode, index)) {
      return zone;
    }

    const storm = getSimulatedStormReading(zone.zoneCode);
    return {
      ...zone,
      waveHeightM: storm.waveHeightM,
      windSpeedKnots: storm.windSpeedKnots,
      precipitationMm: storm.precipitationMm,
      safetyStatus: classifySafetyStatus(storm.waveHeightM),
      isSimulated: true,
      recordedAt: nowIso,
    };
  });

  return {
    ...base,
    simulateStorm: true,
    zones,
  };
}

export class MarineWeatherService implements MarineWeatherModuleContract {
  private cache: CachedWeatherEntry | null = null;
  private inFlightFetch: Promise<ZonesWeatherResponseDto> | null = null;
  private consecutiveFailures = 0;
  private circuitOpenUntil = 0;
  private lastLatencyMs: number | null = null;

  constructor(
    private readonly marineWeatherRepo: MarineWeatherRepository,
    private readonly marketSyncModule: MarketSyncModuleContract,
  ) {}

  async getZonesWithWeather(
    options: GetZonesWithWeatherOptions = {},
  ): Promise<ZonesWeatherResponseDto> {
    const simulateStorm = options.simulateStorm === true;
    const refresh = options.refresh === true;

    const baseWeather = await this.loadRealWeather(refresh);
    if (simulateStorm) {
      return applyStormSimulation(baseWeather);
    }

    return baseWeather;
  }

  async getLatestWeatherByZoneId(
    zoneId: number,
    simulateStorm = false,
  ): Promise<ZoneWeatherDto | null> {
    const response = await this.getZonesWithWeather({ simulateStorm });
    return response.zones.find((zone) => zone.zoneId === zoneId) ?? null;
  }

  async getSystemStatus(): Promise<SystemStatusResponseDto> {
    const checkedAt = new Date().toISOString();

    const [meteoResult, marketResult] = await Promise.allSettled([
      this.getZonesWithWeather({ refresh: false }),
      this.marketSyncModule.getLatestPrices(),
    ]);

    let meteoIntegration: IntegrationStatusDto;
    let meteoWaveHeightM: number | null = null;
    let meteoZoneName: string | null = null;
    let meteoIsFallback = false;

    if (meteoResult.status === "fulfilled") {
      const payload = meteoResult.value;
      const sampleZone = payload.zones[1] ?? payload.zones[0] ?? null;
      meteoWaveHeightM = sampleZone?.waveHeightM ?? null;
      meteoZoneName = sampleZone?.zoneName ?? null;
      meteoIsFallback = payload.isFallback;

      if (!payload.isFallback) {
        meteoIntegration = {
          id: "meteo",
          label: "Cuaca Laut",
          state: "online",
          detail:
            sampleZone !== null
              ? `Open-Meteo aktif · ${sampleZone.zoneName} (${sampleZone.waveHeightM.toFixed(1)} m)`
              : "Open-Meteo Marine API aktif",
          latencyMs: this.lastLatencyMs,
        };
      } else {
        meteoIntegration = {
          id: "meteo",
          label: "Cuaca Laut",
          state: "degraded",
          detail:
            payload.source === "db-snapshot"
              ? "Memakai snapshot cuaca terakhir dari database"
              : "Memakai dataset cuaca fallback aman",
          latencyMs: this.lastLatencyMs,
        };
      }
    } else {
      meteoIsFallback = true;
      meteoIntegration = {
        id: "meteo",
        label: "Cuaca Laut",
        state: "offline",
        detail: "Gagal memeriksa status cuaca laut",
        latencyMs: null,
      };
    }

    const hasTelegramConfig = Boolean(
      process.env.TELEGRAM_BOT_TOKEN?.trim() &&
        process.env.TELEGRAM_CHAT_ID?.trim(),
    );
    const telegramIntegration: IntegrationStatusDto = hasTelegramConfig
      ? {
          id: "telegram",
          label: "Notif Telegram",
          state: "online",
          detail: "Bot Telegram Posko siap mengirim peringatan",
          latencyMs: null,
        }
      : {
          id: "telegram",
          label: "Notif Telegram",
          state: "degraded",
          detail: "Mode demo lokal (token bot Telegram belum dikonfigurasi)",
          latencyMs: null,
        };

    let tpiIntegration: IntegrationStatusDto;
    if (marketResult.status === "fulfilled") {
      const market = marketResult.value;
      if (market.lastSyncedAt) {
        tpiIntegration = {
          id: "tpi",
          label: "Harga TPI",
          state: "online",
          detail: `Tersinkron · ${market.commodities.length} komoditas`,
          latencyMs: null,
        };
      } else {
        tpiIntegration = {
          id: "tpi",
          label: "Harga TPI",
          state: "degraded",
          detail: "Belum ada data harga tersinkron hari ini",
          latencyMs: null,
        };
      }
    } else {
      tpiIntegration = {
        id: "tpi",
        label: "Harga TPI",
        state: "offline",
        detail: "Gagal memuat status sinkronisasi harga TPI",
        latencyMs: null,
      };
    }

    const integrations: IntegrationStatusDto[] = [
      meteoIntegration,
      telegramIntegration,
      tpiIntegration,
    ];

    const overallState: IntegrationHealthState = integrations.some(
      (item) => item.state === "offline",
    )
      ? "offline"
      : integrations.some((item) => item.state === "degraded")
        ? "degraded"
        : "online";

    return {
      checkedAt,
      overallState,
      meteoWaveHeightM,
      meteoZoneName,
      meteoIsFallback,
      integrations,
    };
  }

  private async loadRealWeather(
    refresh: boolean,
  ): Promise<ZonesWeatherResponseDto> {
    const now = Date.now();

    if (!refresh && this.cache && this.cache.expiresAt > now) {
      return this.cache.value;
    }

    if (this.inFlightFetch && !refresh) {
      return this.inFlightFetch;
    }

    const task = this.fetchAndPersistRealWeather(refresh).finally(() => {
      if (this.inFlightFetch === task) {
        this.inFlightFetch = null;
      }
    });

    this.inFlightFetch = task;
    return task;
  }

  private async fetchAndPersistRealWeather(
    refresh: boolean,
  ): Promise<ZonesWeatherResponseDto> {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const [zones, latestDbMap] = await Promise.all([
      this.marineWeatherRepo.findAllZones(),
      this.marineWeatherRepo.findLatestRealSnapshotsMap(),
    ]);

    if (zones.length === 0) {
      const emptyResponse: ZonesWeatherResponseDto = {
        source: "fallback",
        fetchedAt: nowIso,
        isFallback: true,
        simulateStorm: false,
        zones: [],
      };
      return emptyResponse;
    }

    const isCircuitOpen = !refresh && now < this.circuitOpenUntil;

    if (!isCircuitOpen) {
      try {
        const { readingsByZoneId, latencyMs } = await fetchOpenMeteoBatch(
          zones.map((zone) => ({
            zoneId: zone.zoneId,
            centerLat: Number(zone.centerLat),
            centerLng: Number(zone.centerLng),
          })),
        );

        this.consecutiveFailures = 0;
        this.circuitOpenUntil = 0;
        this.lastLatencyMs = latencyMs;

        const zoneDtos: ZoneWeatherDto[] = await Promise.all(
          zones.map(async (zone, index) => {
            const liveReading = readingsByZoneId.get(zone.zoneId);
            const existingSnapshot = latestDbMap.get(zone.zoneId) ?? null;

            if (!liveReading) {
              if (existingSnapshot) {
                return toZoneWeatherDto(zone, existingSnapshot);
              }
              return toSyntheticZoneWeatherDto(zone, index, nowIso);
            }

            const shouldInsert =
              !existingSnapshot ||
              now - existingSnapshot.recordedAt.getTime() >=
                DB_SNAPSHOT_THROTTLE_MS;

            if (shouldInsert) {
              try {
                const inserted = await this.marineWeatherRepo.insertSnapshot({
                  zoneId: zone.zoneId,
                  waveHeightM: liveReading.waveHeightM,
                  windSpeedKnots: liveReading.windSpeedKnots,
                  precipitationMm: liveReading.precipitationMm,
                  isSimulated: false,
                });
                return toZoneWeatherDto(zone, inserted);
              } catch (insertError) {
                console.warn(
                  `Gagal menyimpan weather snapshot untuk zona ${zone.zoneId}:`,
                  insertError,
                );
              }
            }

            return {
              zoneId: zone.zoneId,
              zoneCode: zone.zoneCode,
              zoneName: zone.zoneName,
              centerLat: Number(zone.centerLat),
              centerLng: Number(zone.centerLng),
              waveHeightM: liveReading.waveHeightM,
              windSpeedKnots: liveReading.windSpeedKnots,
              precipitationMm: liveReading.precipitationMm,
              safetyStatus: classifySafetyStatus(liveReading.waveHeightM),
              isSimulated: false,
              weatherId: existingSnapshot?.weatherId ?? null,
              recordedAt: nowIso,
            };
          }),
        );

        const response: ZonesWeatherResponseDto = {
          source: "open-meteo",
          fetchedAt: nowIso,
          isFallback: false,
          simulateStorm: false,
          zones: zoneDtos,
        };

        this.cache = {
          expiresAt: now + WEATHER_CACHE_TTL_MS,
          latencyMs,
          value: response,
        };

        return response;
      } catch (error) {
        this.consecutiveFailures += 1;
        if (this.consecutiveFailures >= CIRCUIT_BREAKER_FAILURE_THRESHOLD) {
          this.circuitOpenUntil = now + CIRCUIT_BREAKER_COOLDOWN_MS;
        }
        console.warn("Open-Meteo fetch gagal, memakai fallback:", error);
      }
    }

    // Fallback urutan 1: stale cache di memori
    if (this.cache && this.cache.value.zones.length > 0) {
      return {
        ...this.cache.value,
        isFallback: true,
        simulateStorm: false,
      };
    }

    // Fallback urutan 2: snapshot DB terakhir (`v_zone_weather_status`)
    const hasAnyDbSnapshot = zones.some((zone) => latestDbMap.has(zone.zoneId));
    if (hasAnyDbSnapshot) {
      const zoneDtos = zones.map((zone, index) => {
        const snapshot = latestDbMap.get(zone.zoneId);
        if (snapshot) {
          return toZoneWeatherDto(zone, snapshot);
        }
        return toSyntheticZoneWeatherDto(zone, index, nowIso);
      });

      const dbFallback: ZonesWeatherResponseDto = {
        source: "db-snapshot",
        fetchedAt: nowIso,
        isFallback: true,
        simulateStorm: false,
        zones: zoneDtos,
      };
      return dbFallback;
    }

    // Fallback urutan 3: dataset sintetis aman
    const source: WeatherDataSource = "fallback";
    return {
      source,
      fetchedAt: nowIso,
      isFallback: true,
      simulateStorm: false,
      zones: zones.map((zone, index) =>
        toSyntheticZoneWeatherDto(zone, index, nowIso),
      ),
    };
  }
}
