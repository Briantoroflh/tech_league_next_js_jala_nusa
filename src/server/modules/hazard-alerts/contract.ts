import type {
  HazardDashboardDto,
  HazardEventDto,
  HazardExposureDto,
  HazardLastGpsDto,
  MyActiveHazardDto,
} from "./dto/hazard-event-dto";
import type { RespondHazardResultDto } from "./dto/respond-hazard-result-dto";
import type { ScanHazardsResultDto } from "./dto/scan-hazards-result-dto";
import type { RespondHazardInput } from "./validation/respond-hazard-validation";
import type { SimulateHazardInput } from "./validation/simulate-hazard-validation";

export type {
  HazardDashboardDto,
  HazardEventDto,
  HazardExposureDto,
  HazardLastGpsDto,
  MyActiveHazardDto,
  RespondHazardInput,
  RespondHazardResultDto,
  ScanHazardsResultDto,
  SimulateHazardInput,
};

export interface HazardAlertsModuleContract {
  getActiveHazards(userEmail: string): Promise<HazardDashboardDto>;
  scanHazards(userEmail?: string): Promise<ScanHazardsResultDto>;
  simulateHazard(
    userEmail: string,
    input: SimulateHazardInput,
  ): Promise<HazardEventDto>;
  respondToHazard(
    userEmail: string,
    hazardEventId: number,
    input: RespondHazardInput,
  ): Promise<RespondHazardResultDto>;
  resolveHazard(
    userEmail: string,
    hazardEventId: number,
  ): Promise<HazardEventDto>;
}
