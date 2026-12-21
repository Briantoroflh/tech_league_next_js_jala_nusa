import type {
  SavedTripDto,
  SaveTripInputDto,
  TripModuleContract,
} from "./contract";
import type { TripRepository } from "./repository";

export class TripService implements TripModuleContract {
  constructor(private readonly repository: TripRepository) {}

  async saveTripAndChecklist(input: SaveTripInputDto): Promise<SavedTripDto> {
    return this.repository.createTripWithChecklist(input);
  }

  async getTripById(tripId: number): Promise<SavedTripDto | null> {
    return this.repository.findById(tripId);
  }
}
