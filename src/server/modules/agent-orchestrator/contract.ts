import type { ApproveTripRequestDto } from "./dto/approve-trip-request-dto";
import type { ApproveTripResponseDto } from "./dto/approve-trip-response-dto";
import type { PlanTripRequestDto } from "./dto/plan-trip-request-dto";
import type { PlanTripResponseDto } from "./dto/plan-trip-response-dto";

export type {
  ApproveTripRequestDto,
  ApproveTripResponseDto,
  PlanTripRequestDto,
  PlanTripResponseDto,
};

export interface AgentOrchestratorModuleContract {
  runPlanningWorkflow(
    userEmail: string,
    input: PlanTripRequestDto,
  ): Promise<PlanTripResponseDto>;
  approvePlannedTrip(
    userEmail: string,
    input: ApproveTripRequestDto,
    idempotencyKey?: string,
  ): Promise<ApproveTripResponseDto>;
}
