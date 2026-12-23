import type { TripInsightItemDto } from "./dto/trip-insight-item-dto";
import type {
  TripInsightMode,
  TripInsightResponseDto,
  TripInsightSource,
} from "./dto/trip-insight-response-dto";
import type { GetTripInsightQueryInput } from "./validation/get-trip-insight-validation";

export type {
  GetTripInsightQueryInput,
  TripInsightItemDto,
  TripInsightMode,
  TripInsightResponseDto,
  TripInsightSource,
};

export interface TripInsightsModuleContract {
  getInsights(
    userEmail: string,
    query: GetTripInsightQueryInput,
  ): Promise<TripInsightResponseDto>;
}
