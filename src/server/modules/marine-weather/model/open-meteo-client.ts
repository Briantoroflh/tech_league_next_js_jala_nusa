import {
  kmhToKnots,
  OPEN_METEO_TIMEOUT_MS,
  roundMetric,
  type ZoneWeatherReading,
} from "./marine-weather-model";

export interface ZoneCoordinateInput {
  zoneId: number;
  centerLat: number;
  centerLng: number;
}

interface OpenMeteoMarineEntry {
  current?: {
    wave_height?: number | null;
  };
}

interface OpenMeteoForecastEntry {
  current?: {
    wind_speed_10m?: number | null;
    precipitation?: number | null;
  };
}

export interface OpenMeteoBatchResult {
  readingsByZoneId: Map<number, ZoneWeatherReading>;
  latencyMs: number;
}

function normalizeBatchResponse<T>(raw: T | T[]): T[] {
  return Array.isArray(raw) ? raw : [raw];
}

export async function fetchOpenMeteoBatch(
  zones: ZoneCoordinateInput[],
  timeoutMs: number = OPEN_METEO_TIMEOUT_MS,
): Promise<OpenMeteoBatchResult> {
  if (zones.length === 0) {
    return { readingsByZoneId: new Map(), latencyMs: 0 };
  }

  const lats = zones.map((zone) => zone.centerLat.toFixed(6)).join(",");
  const lngs = zones.map((zone) => zone.centerLng.toFixed(6)).join(",");

  const marineUrl = `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}&current=wave_height`;
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=wind_speed_10m,precipitation`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const [marineRes, forecastRes] = await Promise.all([
      fetch(marineUrl, {
        signal: controller.signal,
        cache: "no-store",
      }),
      fetch(forecastUrl, {
        signal: controller.signal,
        cache: "no-store",
      }),
    ]);

    if (!marineRes.ok) {
      throw new Error(`Open-Meteo Marine API HTTP ${marineRes.status}`);
    }
    if (!forecastRes.ok) {
      throw new Error(`Open-Meteo Forecast API HTTP ${forecastRes.status}`);
    }

    const [marineJson, forecastJson] = (await Promise.all([
      marineRes.json(),
      forecastRes.json(),
    ])) as [
      OpenMeteoMarineEntry | OpenMeteoMarineEntry[],
      OpenMeteoForecastEntry | OpenMeteoForecastEntry[],
    ];

    const marineList = normalizeBatchResponse(marineJson);
    const forecastList = normalizeBatchResponse(forecastJson);

    const readingsByZoneId = new Map<number, ZoneWeatherReading>();

    zones.forEach((zone, index) => {
      const waveRaw = marineList[index]?.current?.wave_height;
      const windKmhRaw = forecastList[index]?.current?.wind_speed_10m;
      const precipRaw = forecastList[index]?.current?.precipitation;

      if (typeof waveRaw !== "number" || !Number.isFinite(waveRaw)) {
        return;
      }

      readingsByZoneId.set(zone.zoneId, {
        waveHeightM: roundMetric(waveRaw, 2),
        windSpeedKnots:
          typeof windKmhRaw === "number" && Number.isFinite(windKmhRaw)
            ? kmhToKnots(windKmhRaw)
            : 0,
        precipitationMm:
          typeof precipRaw === "number" && Number.isFinite(precipRaw)
            ? roundMetric(precipRaw, 2)
            : 0,
      });
    });

    if (readingsByZoneId.size === 0) {
      throw new Error("Open-Meteo tidak mengembalikan data wave_height valid");
    }

    return {
      readingsByZoneId,
      latencyMs: Math.max(1, Date.now() - startedAt),
    };
  } finally {
    clearTimeout(timer);
  }
}
