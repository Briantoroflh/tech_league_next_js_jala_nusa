import type { ApproveTripRequestDto } from "./dto/approve-trip-request-dto";
import type { ApproveTripResponseDto } from "./dto/approve-trip-response-dto";
import type { PendingPlanItemDto } from "./dto/pending-plan-dto";
import type { PlanTripRequestDto } from "./dto/plan-trip-request-dto";
import type { PlanTripResponseDto } from "./dto/plan-trip-response-dto";

export type {
  ApproveTripRequestDto,
  ApproveTripResponseDto,
  PendingPlanItemDto,
  PlanTripRequestDto,
  PlanTripResponseDto,
};

export interface AgentOrchestratorModuleContract {
  runPlanningWorkflow(
    userEmail: string,
    input: PlanTripRequestDto,
  ): Promise<PlanTripResponseDto>;
  listPendingPlans(
    userEmail: string,
    vesselId?: number,
  ): Promise<PendingPlanItemDto[]>;
  deletePendingPlan(
    userEmail: string,
    sessionId: string,
  ): Promise<{ sessionId: string; deleted: true }>;
  approvePlannedTrip(
    userEmail: string,
    input: ApproveTripRequestDto,
    idempotencyKey?: string,
  ): Promise<ApproveTripResponseDto>;
}
