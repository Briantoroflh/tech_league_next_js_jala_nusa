import type { DemoZone } from "./demo-data";

export interface ZoneFishItem {
  fishId: number;
  commonName: string;
  pricePerKg: number;
  baselineCatchKg: number;
}

export interface FishingZoneItem {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  fishes: ZoneFishItem[];
}

export interface ZonesListPayload {
  rotationIntervalMinutes: number;
  rotationBucket: number;
  rotatedAt: string;
  nextRotationAt: string;
  month: number;
  portId: number | null;
  seaBearingDeg?: number | null;
  seaBearingSource?: "open-meteo-marine" | "fallback" | null;
  zones: FishingZoneItem[];
}

const EARTH_RADIUS_KM = 6371;
const MAX_VALID_ZONE_DISTANCE_KM = 65;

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

const FALLBACK_POLAR_OFFSETS: ReadonlyArray<{
  distanceKm: number;
  angleOffsetDeg: number;
}> = [
  { distanceKm: 12, angleOffsetDeg: -14 },
  { distanceKm: 24, angleOffsetDeg: 10 },
  { distanceKm: 38, angleOffsetDeg: -6 },
];

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function haversineDistanceKm(
  a: [number, number],
  b: [number, number],
): number {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function getKnownPortSeaBearing(portName?: string | null): number | null {
  const normalized = (portName ?? "").toLowerCase();
  const matched = FALLBACK_PORT_BEARINGS.find((item) =>
    normalized.includes(item.keyword),
  );
  return matched ? matched.bearingDeg : null;
}

export function computePortRelativeZoneLatLng(
  portLatLng: [number, number],
  portName: string,
  zoneIndex: number,
  distanceKm?: number,
): [number, number] {
  const baseBearing = getKnownPortSeaBearing(portName) ?? 180;
  const polar = FALLBACK_POLAR_OFFSETS[zoneIndex] ?? {
    distanceKm: distanceKm ?? 12 + zoneIndex * 12,
    angleOffsetDeg: 0,
  };
  const d = (distanceKm ?? polar.distanceKm) / EARTH_RADIUS_KM;
  const brng = toRad(((baseBearing + polar.angleOffsetDeg) % 360 + 360) % 360);
  const lat1 = toRad(portLatLng[0]);
  const lng1 = toRad(portLatLng[1]);

  const sinLat2 =
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng);
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
  const y = Math.sin(brng) * Math.sin(d) * Math.cos(lat1);
  const x = Math.cos(d) - Math.sin(lat1) * Math.sin(lat2);
  const lng2 = lng1 + Math.atan2(y, x);

  return [Number(toDeg(lat2).toFixed(6)), Number(toDeg(lng2).toFixed(6))];
}

export async function fetchZones(params?: {
  portId?: number;
  month?: number;
}): Promise<ZonesListPayload | null> {
  const search = new URLSearchParams();
  if (params?.portId !== undefined) search.set("portId", String(params.portId));
  if (params?.month !== undefined) search.set("month", String(params.month));

  const query = search.toString();
  const res = await fetch(`/api/zones${query ? `?${query}` : ""}`, {
    cache: "no-store",
  });

  if (!res.ok) return null;
  const json = (await res.json()) as { data?: ZonesListPayload };
  return json.data ?? null;
}

/** Padankan zona dari DB ke slot DemoZone (A/B/C) berdasarkan kode atau urutan. */
export function applyDatabaseZoneToDemoZone(
  baseZone: DemoZone,
  zoneIndex: number,
  dbZones: FishingZoneItem[],
  activePort: { name: string; latLng: [number, number] },
  useServerCoordinates = false,
): DemoZone {
  const expectedCode = `ZONA_${baseZone.id}`;
  const matched =
    dbZones.find((z) => z.zoneCode.toUpperCase() === expectedCode) ??
    dbZones[zoneIndex];

  const fallbackLatLng = computePortRelativeZoneLatLng(
    activePort.latLng,
    activePort.name,
    zoneIndex,
    baseZone.distanceKm,
  );

  if (!matched) {
    return {
      ...baseZone,
      latLng: fallbackLatLng,
    };
  }

  const serverLatLng: [number, number] = [matched.centerLat, matched.centerLng];
  const hasKnownBearing = getKnownPortSeaBearing(activePort.name) !== null;
  const isServerCoordValid =
    !hasKnownBearing &&
    useServerCoordinates &&
    Number.isFinite(matched.centerLat) &&
    Number.isFinite(matched.centerLng) &&
    haversineDistanceKm(activePort.latLng, serverLatLng) <=
      MAX_VALID_ZONE_DISTANCE_KM;

  const primaryFish = matched.fishes[0];
  const fishNames =
    matched.fishes.length > 0
      ? matched.fishes.map((f) => f.commonName)
      : baseZone.fish;

  return {
    ...baseZone,
    name: matched.zoneName || baseZone.name,
    fish: fishNames,
    tpiPricePerKg: primaryFish?.pricePerKg ?? baseZone.tpiPricePerKg,
    baseCatchKg:
      primaryFish && primaryFish.baselineCatchKg > 0
        ? Math.round(primaryFish.baselineCatchKg)
        : baseZone.baseCatchKg,
    latLng: isServerCoordValid ? serverLatLng : fallbackLatLng,
  };
}
