import type { TripInsightItemDto } from "./trip-insight-item-dto";

export type TripInsightMode = "OVERALL" | "SINGLE_TRIP";
export type TripInsightSource = "LLM" | "CACHE" | "FALLBACK";

export interface TripInsightResponseDto {
  mode: TripInsightMode;
  tripId: number | null;
  tripCode: string | null;
  source: TripInsightSource;
  modelName: string | null;
  generatedAt: string;
  items: TripInsightItemDto[];
}
