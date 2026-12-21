export type SeaBearingSource = "open-meteo-marine" | "fallback";

export interface SeaBearingResult {
  bearingDeg: number;
  source: SeaBearingSource;
  detectedWaveM: number | null;
}

const EARTH_RADIUS_KM = 6371;
const SAMPLE_RADIUS_KM = 40;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 jam per dermaga
const OPEN_METEO_TIMEOUT_MS = 4500;

const CANDIDATE_BEARINGS = [0, 45, 90, 135, 180, 225, 270, 315] as const;

/** Arah hadap laut cadangan untuk 5 dermaga utama bila Open-Meteo offline/timeout. */
const FALLBACK_PORT_BEARINGS: ReadonlyArray<{
  keyword: string;
  bearingDeg: number;
}> = [
  { keyword: "muara baru", bearingDeg: 0 },
  { keyword: "tegal", bearingDeg: 0 },
  { keyword: "pelabuhanratu", bearingDeg: 225 },
  { keyword: "cilacap", bearingDeg: 175 },
  { keyword: "benoa", bearingDeg: 160 },
];

/** Sebaran jarak & sudut relatif terhadap bearing laut utama untuk Zona A/B/C. */
export const ZONE_POLAR_OFFSETS: ReadonlyArray<{
  distanceKm: number;
  angleOffsetDeg: number;
}> = [
  { distanceKm: 12, angleOffsetDeg: -14 },
  { distanceKm: 24, angleOffsetDeg: 10 },
  { distanceKm: 38, angleOffsetDeg: -6 },
];

interface CacheEntry {
  value: SeaBearingResult;
  expiresAt: number;
}

const seaBearingCache = new Map<string, CacheEntry>();

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function normalizeBearing(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Hitung titik koordinat tujuan dari titik asal berdasarkan jarak (km) dan bearing (derajat). */
export function computeDestinationPoint(
  lat: number,
  lng: number,
  distanceKm: number,
  bearingDeg: number,
): { lat: number; lng: number } {
  const angularDistance = distanceKm / EARTH_RADIUS_KM;
  const bearingRad = toRad(normalizeBearing(bearingDeg));
  const lat1 = toRad(lat);
  const lng1 = toRad(lng);

  const sinLat2 =
    Math.sin(lat1) * Math.cos(angularDistance) +
    Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearingRad);
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));

  const y = Math.sin(bearingRad) * Math.sin(angularDistance) * Math.cos(lat1);
  const x = Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2);
  const lng2 = lng1 + Math.atan2(y, x);

  return {
    lat: Number(toDeg(lat2).toFixed(6)),
    lng: Number(toDeg(lng2).toFixed(6)),
  };
}

export function getKnownPortSeaBearing(portName?: string | null): number | null {
  const normalized = (portName ?? "").toLowerCase();
  const matched = FALLBACK_PORT_BEARINGS.find((item) =>
    normalized.includes(item.keyword),
  );
  return matched ? matched.bearingDeg : null;
}

export function getFallbackSeaBearing(portName?: string | null): number {
  return getKnownPortSeaBearing(portName) ?? 180;
}

/**
 * Pilih arah tengah dari rangkaian indeks laut terpanjang yang bersebelahan
 * (circular) agar zona mengarah ke laut terbuka, bukan menyisir pantai.
 */
function pickWidestSeaArcBearing(
  seaFlags: readonly boolean[],
  waves: ReadonlyArray<number | null>,
  fallbackBearing: number,
): { bearingDeg: number; waveM: number | null } | null {
  const n = seaFlags.length;
  if (n === 0 || !seaFlags.some(Boolean)) return null;

  // Jika semua titik sampel dalam radius 40 km mengembalikan data gelombang
  // (resolusi grid kasar di sekitar garis pantai), gunakan arah laut cadangan dermaga.
  if (seaFlags.every(Boolean)) {
    const fallbackIdx =
      Math.round(normalizeBearing(fallbackBearing) / 45) % CANDIDATE_BEARINGS.length;
    return { bearingDeg: fallbackBearing, waveM: waves[fallbackIdx] ?? null };
  }

  let bestStart = 0;
  let bestLen = 0;

  for (let i = 0; i < n; i += 1) {
    if (!seaFlags[i]) continue;
    let len = 0;
    while (len < n && seaFlags[(i + len) % n]) {
      len += 1;
    }
    if (len > bestLen) {
      bestLen = len;
      bestStart = i;
    }
  }

  const midIdx = (bestStart + Math.floor((bestLen - 1) / 2)) % n;
  let bearingDeg: number = CANDIDATE_BEARINGS[midIdx];

  // Jika jumlah arah laut genap, ambil sudut tengah di antara dua titik tengahnya.
  if (bestLen % 2 === 0) {
    bearingDeg = normalizeBearing(bearingDeg + 22.5);
  }

  return {
    bearingDeg,
    waveM: waves[midIdx] ?? null,
  };
}

interface OpenMeteoMarineEntry {
  current?: {
    wave_height?: number | null;
  };
}

export async function detectSeaBearing(
  portLat: number,
  portLng: number,
  portName?: string | null,
  cacheKey?: string,
): Promise<SeaBearingResult> {
  // Untuk dermaga pesisir yang arah lautnya sudah diketahui pasti,
  // langsung gunakan arah geografis asli agar grid kasar Open-Meteo tidak mengarahkan zona ke daratan.
  const knownBearing = getKnownPortSeaBearing(portName);
  if (knownBearing !== null) {
    return {
      bearingDeg: knownBearing,
      source: "fallback",
      detectedWaveM: null,
    };
  }

  const resolvedKey =
    cacheKey ?? `${portLat.toFixed(4)},${portLng.toFixed(4)}`;
  const cached = seaBearingCache.get(resolvedKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const fallbackBearing = getFallbackSeaBearing(portName);
  const candidates = CANDIDATE_BEARINGS.map((deg) =>
    computeDestinationPoint(portLat, portLng, SAMPLE_RADIUS_KM, deg),
  );

  const lats = candidates.map((c) => c.lat).join(",");
  const lngs = candidates.map((c) => c.lng).join(",");
  const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lats}&longitude=${lngs}&current=wave_height&models=ncep_gfswave025`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OPEN_METEO_TIMEOUT_MS);

    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`Open-Meteo status ${res.status}`);
    }

    const raw = (await res.json()) as
      | OpenMeteoMarineEntry[]
      | OpenMeteoMarineEntry;
    const entries = Array.isArray(raw) ? raw : [raw];

    const waves = CANDIDATE_BEARINGS.map((_, idx) => {
      const h = entries[idx]?.current?.wave_height;
      return typeof h === "number" && Number.isFinite(h) ? h : null;
    });
    const seaFlags = waves.map((w) => w !== null);

    const picked = pickWidestSeaArcBearing(seaFlags, waves, fallbackBearing);
    if (!picked) {
      throw new Error("Tidak ada sel laut terdeteksi di sekitar dermaga.");
    }

    const result: SeaBearingResult = {
      bearingDeg: picked.bearingDeg,
      source: "open-meteo-marine",
      detectedWaveM: picked.waveM,
    };

    seaBearingCache.set(resolvedKey, {
      value: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return result;
  } catch {
    const fallbackResult: SeaBearingResult = {
      bearingDeg: fallbackBearing,
      source: "fallback",
      detectedWaveM: null,
    };

    // Cache singkat (5 menit) agar tidak membebani request saat offline.
    seaBearingCache.set(resolvedKey, {
      value: fallbackResult,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    return fallbackResult;
  }
}
