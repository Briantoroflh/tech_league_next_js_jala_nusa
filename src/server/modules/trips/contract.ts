import type { SaveTripInputDto } from "./dto/save-trip-input-dto";
import type { SavedTripDto } from "./dto/saved-trip-dto";

export type { SavedTripDto, SaveTripInputDto };

export interface TripModuleContract {
  saveTripAndChecklist(input: SaveTripInputDto): Promise<SavedTripDto>;
  getTripById(tripId: number): Promise<SavedTripDto | null>;
}
