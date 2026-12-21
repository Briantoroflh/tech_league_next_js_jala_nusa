import type { DemoZone, WaveStatus } from "./demo-data";

export interface WeatherEvaluatable {
  waveM: number;
  windKnot: number;
  waveStatus: WaveStatus;
  blockedByDanger: boolean;
}

export type WeatherSafetyStatus =
  | "HIJAU_AMAN"
  | "KUNING_WASPADA"
  | "MERAH_BAHAYA";

export interface ZoneWeatherItem {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  waveHeightM: number;
  windSpeedKnots: number;
  precipitationMm: number;
  safetyStatus: WeatherSafetyStatus;
  isSimulated: boolean;
  weatherId: number | null;
  recordedAt: string;
}

export interface ZonesWeatherPayload {
  source: "open-meteo" | "db-snapshot" | "fallback";
  fetchedAt: string;
  isFallback: boolean;
  simulateStorm: boolean;
  zones: ZoneWeatherItem[];
}

export interface SystemIntegrationItem {
  id: "meteo" | "telegram" | "tpi";
  label: string;
  state: "online" | "degraded" | "offline";
  detail: string;
  latencyMs: number | null;
}

export interface SystemStatusPayload {
  checkedAt: string;
  overallState: "online" | "degraded" | "offline";
  meteoWaveHeightM: number | null;
  meteoZoneName: string | null;
  meteoIsFallback: boolean;
  integrations: SystemIntegrationItem[];
}

export async function fetchZonesWeather(params?: {
  simulateStorm?: boolean;
  refresh?: boolean;
}): Promise<ZonesWeatherPayload | null> {
  const search = new URLSearchParams();
  if (params?.simulateStorm) search.set("simulateStorm", "true");
  if (params?.refresh) search.set("refresh", "true");

  const query = search.toString();
  const res = await fetch(`/api/zones/weather${query ? `?${query}` : ""}`, {
    cache: "no-store",
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { data?: ZonesWeatherPayload };
  return json.data ?? null;
}

export async function fetchSystemStatus(): Promise<SystemStatusPayload | null> {
  const res = await fetch("/api/system/status", {
    cache: "no-store",
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { data?: SystemStatusPayload };
  return json.data ?? null;
}

export function mapSafetyStatusToWaveStatus(
  safetyStatus: WeatherSafetyStatus,
): WaveStatus {
  if (safetyStatus === "HIJAU_AMAN") return "aman";
  if (safetyStatus === "KUNING_WASPADA") return "waspada";
  return "bahaya";
}

export function findMatchingZoneWeather(
  baseZone: DemoZone,
  zoneIndex: number,
  weatherZones: ZoneWeatherItem[] | undefined,
): ZoneWeatherItem | null {
  if (!weatherZones || weatherZones.length === 0) return null;
  const expectedCode = `ZONA_${baseZone.id}`;
  const expectedLabel = `ZONA ${baseZone.id}`;
  return (
    weatherZones.find((item) => {
      const code = item.zoneCode.trim().toUpperCase();
      return (
        code === expectedCode ||
        code === expectedLabel ||
        code === baseZone.id
      );
    }) ??
    weatherZones[zoneIndex] ??
    null
  );
}

export function applyWeatherToEvaluation<T extends WeatherEvaluatable>(
  baseEvaluation: T,
  weather: ZoneWeatherItem | null,
): T {
  if (!weather) return baseEvaluation;

  const waveStatus = mapSafetyStatusToWaveStatus(weather.safetyStatus);
  return {
    ...baseEvaluation,
    waveM: weather.waveHeightM,
    windKnot: Math.round(weather.windSpeedKnots * 10) / 10,
    waveStatus,
    blockedByDanger: waveStatus === "bahaya",
  };
}
