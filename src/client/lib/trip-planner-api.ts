import type { WaveStatus } from "./demo-data";

export type TripSafetyStatus =
  | "HIJAU_AMAN"
  | "KUNING_WASPADA"
  | "MERAH_BAHAYA";

export interface TripCalculateRequestPayload {
  vesselId: number;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  simulateStorm?: boolean;
  month?: number;
}

export interface TripZoneEvaluationItem {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  distanceKm: number;
  targets: string[];
  tpiPricePerKg: number;
  baseCatchKg: number;
  reachable: boolean;
  requiredFuelLiters: number;
  blockedByDanger: boolean;
  waveHeightM: number;
  windSpeedKnots: number;
  safetyStatus: TripSafetyStatus;
  catchKg: number;
  grossIncome: number;
  fuelCost: number;
  iceCost: number;
  netProfit: number;
  calibrationFactor: number;
  calibrationPct: number;
  completedTripsCount: number;
}

export interface TripCalculatePayload {
  vesselId: number;
  vesselName: string;
  homePortName: string;
  homePortLat: number;
  homePortLng: number;
  fuelLiters: number;
  iceKg: number;
  fuelPricePerLiter: number;
  icePricePerKg: number;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  maxRadiusKm: number;
  simulateStorm: boolean;
  recommendedZoneId: number | null;
  zones: TripZoneEvaluationItem[];
  cached: boolean;
  calculatedAt: string;
}

export function mapSafetyStatusToWaveStatus(
  status: TripSafetyStatus,
): WaveStatus {
  if (status === "MERAH_BAHAYA") return "bahaya";
  if (status === "KUNING_WASPADA") return "waspada";
  return "aman";
}

export function findMatchingTripZoneEvaluation(
  zoneCode: string,
  zoneIndex: number,
  evaluatedZones?: TripZoneEvaluationItem[],
): TripZoneEvaluationItem | null {
  if (!evaluatedZones || evaluatedZones.length === 0) return null;
  const normalizedCode = zoneCode.trim().toUpperCase();
  const byCode = evaluatedZones.find(
    (item) => item.zoneCode.trim().toUpperCase() === normalizedCode,
  );
  if (byCode) return byCode;

  const letterMatch = normalizedCode.match(/([A-D])$/);
  if (letterMatch) {
    const suffix = letterMatch[1];
    const bySuffix = evaluatedZones.find((item) => {
      const code = item.zoneCode.trim().toUpperCase();
      return code === suffix || code.endsWith(`_${suffix}`) || code.endsWith(` ${suffix}`);
    });
    if (bySuffix) return bySuffix;
  }

  return evaluatedZones[zoneIndex] ?? null;
}

export async function calculateTripProfit(
  payload: TripCalculateRequestPayload,
  signal?: AbortSignal,
): Promise<TripCalculatePayload | null> {
  const response = await fetch("/api/trips/calculate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    return null;
  }

  const json = (await response.json()) as { data?: TripCalculatePayload };
  return json.data ?? null;
}
