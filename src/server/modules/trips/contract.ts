import type {
  ActiveTripDto,
  TripGpsPointDto,
  TripOverdueAlertDto,
  TripTelegramLogDto,
} from "./dto/active-trip-dto";
import type { CheckinTripResultDto } from "./dto/checkin-result-dto";
import type {
  TripChecklistItemDto,
  UpdateChecklistResultDto,
} from "./dto/checklist-item-dto";
import type { DashboardSummaryDto } from "./dto/dashboard-summary-dto";
import type {
  OfficerActiveVoyageDto,
  OfficerCompletedTripAuditDto,
  OfficerFleetReadinessDto,
  OfficerGpsPointDto,
  OfficerOverdueAlertDto,
  OfficerOverviewDto,
  OfficerResolvedAlertDto,
  OfficerTelegramLogDto,
} from "./dto/officer-overview-dto";
import type { SaveTripInputDto } from "./dto/save-trip-input-dto";
import type { SavedTripDto } from "./dto/saved-trip-dto";
import type { TripActorDto } from "./dto/trip-actor-dto";
import type { TripDetailDto } from "./dto/trip-detail-dto";
import type {
  TripListItemDto,
  TripListResponseDto,
} from "./dto/trip-list-dto";
import type { WatchdogTripContextDto } from "./dto/watchdog-trip-context-dto";
import type { ListTripsQueryInput } from "./validation/list-trips-query-validation";
import type { UpdateChecklistInput } from "./validation/update-checklist-validation";

export type {
  ActiveTripDto,
  CheckinTripResultDto,
  DashboardSummaryDto,
  ListTripsQueryInput,
  OfficerActiveVoyageDto,
  OfficerCompletedTripAuditDto,
  OfficerFleetReadinessDto,
  OfficerGpsPointDto,
  OfficerOverdueAlertDto,
  OfficerOverviewDto,
  OfficerResolvedAlertDto,
  OfficerTelegramLogDto,
  SavedTripDto,
  SaveTripInputDto,
  TripActorDto,
  TripChecklistItemDto,
  TripDetailDto,
  TripGpsPointDto,
  TripListItemDto,
  TripListResponseDto,
  TripOverdueAlertDto,
  TripTelegramLogDto,
  UpdateChecklistInput,
  UpdateChecklistResultDto,
  WatchdogTripContextDto,
};

export interface TripModuleContract {
  saveTripAndChecklist(input: SaveTripInputDto): Promise<SavedTripDto>;
  getTripById(tripId: number): Promise<SavedTripDto | null>;
  getActiveTrip(
    userEmail: string,
    vesselId?: number,
  ): Promise<ActiveTripDto | null>;
  updateChecklist(
    userEmail: string,
    tripId: number,
    input: UpdateChecklistInput,
  ): Promise<UpdateChecklistResultDto>;
  completeTripAndLearn(
    userEmail: string,
    tripId: number,
    actualProfit: number,
  ): Promise<CheckinTripResultDto>;
  listTrips(
    userEmail: string,
    query: ListTripsQueryInput,
  ): Promise<TripListResponseDto>;
  getTripDetail(
    userEmail: string,
    tripId: number,
  ): Promise<TripDetailDto | null>;
  getDashboardSummary(userEmail: string): Promise<DashboardSummaryDto>;
  getOfficerOverview(userEmail: string): Promise<OfficerOverviewDto>;
  resolveActorByEmail(userEmail: string): Promise<TripActorDto | null>;
  getWatchdogTripContext(
    tripId: number,
  ): Promise<WatchdogTripContextDto | null>;
  markTripOverdue(tripId: number): Promise<boolean>;
  closeTripFromWatchdog(tripId: number): Promise<boolean>;
  listOverdueCandidates(graceMinutes: number): Promise<WatchdogTripContextDto[]>;
}
