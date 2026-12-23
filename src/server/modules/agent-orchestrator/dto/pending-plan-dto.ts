import type { ZoneEvaluationDto } from "@/server/modules/trip-planner/contract";

export interface PendingPlanItemDto {
  sessionId: string;
  status: "WAITING_HITL";
  vesselId: number;
  vesselName: string;
  homePortName: string;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  simulateStorm: boolean;
  maxRadiusKm: number;
  recommendedZoneId: number | null;
  zones: ZoneEvaluationDto[];
  aiBrief: string;
  telegramPreview: string;
  modelUsed: string;
  createdAt: string;
  expiresAt: string;
}
