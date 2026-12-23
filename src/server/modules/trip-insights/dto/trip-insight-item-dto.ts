export type TripInsightSeverity = "negative" | "warning" | "positive";

export interface TripInsightItemDto {
  severity: TripInsightSeverity;
  headline: string;
  detail: string;
}
