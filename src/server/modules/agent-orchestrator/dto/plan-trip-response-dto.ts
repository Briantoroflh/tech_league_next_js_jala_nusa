import type { AgentTraceDto } from "@/server/modules/agent-trace/contract";
import type { ZoneEvaluationDto } from "@/server/modules/trip-planner/contract";

export interface PlanTripResponseDto {
  sessionId: string;
  status: "WAITING_HITL";
  vesselId: number;
  vesselName: string;
  homePortName: string;
  recommendedZoneId: number | null;
  departureTime: string;
  durationHours: number;
  returnEta: string;
  maxRadiusKm: number;
  simulateStorm: boolean;
  zones: ZoneEvaluationDto[];
  aiBrief: string;
  telegramPreview: string;
  modelUsed: string;
  adkExecuted: boolean;
  traces: AgentTraceDto[];
}
