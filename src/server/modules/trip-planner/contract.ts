import type { EvaluateZonesInputDto } from "./dto/evaluate-zones-input-dto";
import type { EvaluateZonesResponseDto } from "./dto/evaluate-zones-response-dto";
import type { ZoneEvaluationDto } from "./dto/zone-evaluation-dto";

export type {
  EvaluateZonesInputDto,
  EvaluateZonesResponseDto,
  ZoneEvaluationDto,
};

export interface TripPlannerModuleContract {
  evaluateZones(input: EvaluateZonesInputDto): Promise<EvaluateZonesResponseDto>;
}
