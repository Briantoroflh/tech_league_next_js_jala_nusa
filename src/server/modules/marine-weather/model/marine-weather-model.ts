import type { SafetyStatus } from "../dto/zone-weather-dto";

export const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000; // 10 menit
export const DB_SNAPSHOT_THROTTLE_MS = 15 * 60 * 1000; // 15 menit
export const OPEN_METEO_TIMEOUT_MS = 4500; // 3.5–5 detik sesuai handover
export const CIRCUIT_BREAKER_FAILURE_THRESHOLD = 2;
export const CIRCUIT_BREAKER_COOLDOWN_MS = 60 * 1000; // 60 detik

export const KMH_TO_KNOTS_DIVISOR = 1.852;

export const WAVE_SAFE_MAX_M = 1.2;
export const WAVE_WARNING_MAX_M = 1.8;

export interface ZoneWeatherReading {
  waveHeightM: number;
  windSpeedKnots: number;
  precipitationMm: number;
}

export function kmhToKnots(windKmh: number): number {
  if (!Number.isFinite(windKmh) || windKmh < 0) return 0;
  return Number((windKmh / KMH_TO_KNOTS_DIVISOR).toFixed(2));
}

export function roundMetric(value: number, decimals = 2): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Number(value.toFixed(decimals));
}

/**
 * Klasifikasi status keselamatan konsisten dengan view SQL `v_zone_weather_status`.
 */
export function classifySafetyStatus(waveHeightM: number): SafetyStatus {
  if (waveHeightM < WAVE_SAFE_MAX_M) return "HIJAU_AMAN";
  if (waveHeightM <= WAVE_WARNING_MAX_M) return "KUNING_WASPADA";
  return "MERAH_BAHAYA";
}

/**
 * Cek apakah zona termasuk Zona C atau Zona D (target simulasi badai Demo Juri).
 */
export function isStormSimulationTargetZone(
  zoneCode: string,
  zoneIndex: number,
): boolean {
  const normalized = zoneCode.trim().toUpperCase();
  if (
    normalized === "ZONA_C" ||
    normalized === "ZONA C" ||
    normalized === "C" ||
    normalized === "ZONA_D" ||
    normalized === "ZONA D" ||
    normalized === "D" ||
    normalized.endsWith("_C") ||
    normalized.endsWith(" C") ||
    normalized.endsWith("_D") ||
    normalized.endsWith(" D")
  ) {
    return true;
  }

  return zoneIndex >= 2;
}

export function getSimulatedStormReading(zoneCode: string): ZoneWeatherReading {
  const normalized = zoneCode.trim().toUpperCase();
  const isZoneD = normalized.endsWith("D");
  return {
    waveHeightM: isZoneD ? 2.65 : 2.35,
    windSpeedKnots: isZoneD ? 24.5 : 21.8,
    precipitationMm: isZoneD ? 8.4 : 6.2,
  };
}

export function getSyntheticSafeReading(zoneIndex: number): ZoneWeatherReading {
  const presets: ZoneWeatherReading[] = [
    { waveHeightM: 0.65, windSpeedKnots: 7.5, precipitationMm: 0.0 },
    { waveHeightM: 0.72, windSpeedKnots: 8.2, precipitationMm: 0.0 },
    { waveHeightM: 1.35, windSpeedKnots: 12.4, precipitationMm: 0.4 },
    { waveHeightM: 1.48, windSpeedKnots: 13.8, precipitationMm: 0.6 },
  ];

  return presets[zoneIndex % presets.length];
}

export class MarineWeatherModuleError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.name = "MarineWeatherModuleError";
  }
}
