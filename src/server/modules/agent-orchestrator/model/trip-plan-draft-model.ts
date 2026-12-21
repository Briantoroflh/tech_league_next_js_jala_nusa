import type { EvaluateZonesResponseDto } from "@/server/modules/trip-planner/contract";

export interface TripPlanDraftModel {
  sessionId: string;
  userId: number;
  vesselId: number;
  vesselName: string;
  homePortId: number;
  homePortName: string;
  fuelLiters: number;
  iceKg: number;
  fuelPricePerLiter: number;
  icePricePerKg: number;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  simulateStorm: boolean;
  maxRadiusKm: number;
  recommendedZoneId: number | null;
  zones: EvaluateZonesResponseDto["zones"];
  aiBrief: string;
  telegramPreview: string;
  modelUsed: string;
  status: "WAITING_HITL" | "APPROVED" | "EXPIRED" | "FAILED";
  createdAt: string;
  expiresAt: string;
  approvedTripId?: number | null;
}
