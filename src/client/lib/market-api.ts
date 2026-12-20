import type { DemoZone } from "./demo-data";

export interface MarketCommodityItem {
  fishId: number;
  commonName: string;
  pricePerKg: number;
  baselineCatchKg: number | null;
  effectiveDate: string;
}

export interface ZoneCalibrationItem {
  zoneId: number;
  completedTripsCount: number;
  avgActualProfit: number | null;
  avgEstimatedNetProfit: number | null;
  calibrationFactor: number;
}

export interface MarketPricesPayload {
  portId: number | null;
  portName: string | null;
  zoneId: number | null;
  month: number;
  season: string;
  lastSyncedAt: string | null;
  source: string | null;
  commodities: MarketCommodityItem[];
  calibrations: ZoneCalibrationItem[];
}

export interface SyncMarketPayload {
  syncedAt: string;
  portId: number;
  portName: string;
  source: string;
  updatedCount: number;
  season: string;
  commodities: MarketCommodityItem[];
}

export const ZONE_ID_MAP: Record<DemoZone["id"], number> = {
  A: 1,
  B: 2,
  C: 3,
};

export function formatSyncTimeWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    date.toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }) + " WIB"
  );
}

export function formatSyncShortWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    date.toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

export function applyMarketDataToZone(
  zone: DemoZone,
  zoneIndex: number,
  commodities: MarketCommodityItem[],
): DemoZone {
  if (commodities.length === 0) return zone;

  const matched = commodities[zoneIndex % commodities.length];
  if (!matched) return zone;

  const secondary = commodities[(zoneIndex + 1) % commodities.length];
  const fishNames =
    secondary && secondary.fishId !== matched.fishId
      ? [matched.commonName, secondary.commonName]
      : [matched.commonName];

  return {
    ...zone,
    fish: fishNames,
    tpiPricePerKg: matched.pricePerKg,
    baseCatchKg:
      matched.baselineCatchKg !== null && matched.baselineCatchKg > 0
        ? Math.round(matched.baselineCatchKg)
        : zone.baseCatchKg,
  };
}

export function getZoneCalibrationFactor(
  zoneId: DemoZone["id"],
  calibrations: ZoneCalibrationItem[],
): number {
  const numericZoneId = ZONE_ID_MAP[zoneId];
  const found = calibrations.find((item) => item.zoneId === numericZoneId);
  return found?.calibrationFactor ?? 1.0;
}

export async function fetchMarketPrices(params?: {
  portId?: number;
  zoneId?: number;
  month?: number;
}): Promise<MarketPricesPayload | null> {
  const search = new URLSearchParams();
  if (params?.portId !== undefined) search.set("portId", String(params.portId));
  if (params?.zoneId !== undefined) search.set("zoneId", String(params.zoneId));
  if (params?.month !== undefined) search.set("month", String(params.month));

  const query = search.toString();
  const res = await fetch(`/api/market/prices${query ? `?${query}` : ""}`, {
    cache: "no-store",
  });
  if (!res.ok) return null;

  const json = (await res.json()) as { data?: MarketPricesPayload };
  return json.data ?? null;
}

export async function triggerMarketSync(
  portId?: number,
  force: boolean = false,
): Promise<SyncMarketPayload | null> {
  const res = await fetch("/api/market/sync", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(portId !== undefined ? { portId } : {}),
      force,
    }),
  });
  if (!res.ok) return null;

  const json = (await res.json()) as { data?: SyncMarketPayload };
  return json.data ?? null;
}
