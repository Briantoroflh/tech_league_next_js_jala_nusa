import type { ZoneEvaluationDto } from "./zone-evaluation-dto";

export interface EvaluateZonesResponseDto {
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
  zones: ZoneEvaluationDto[];
  cached: boolean;
  calculatedAt: string;
}
