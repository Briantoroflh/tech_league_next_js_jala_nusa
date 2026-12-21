import type { SafetyStatus } from "@/server/modules/marine-weather/contract";

export interface ZoneEvaluationDto {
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
  safetyStatus: SafetyStatus;
  catchKg: number;
  grossIncome: number;
  fuelCost: number;
  iceCost: number;
  netProfit: number;
  calibrationFactor: number;
  calibrationPct: number;
  completedTripsCount: number;
}
