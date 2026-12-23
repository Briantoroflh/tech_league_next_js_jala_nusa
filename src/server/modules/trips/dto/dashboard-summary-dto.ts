import type { ActiveTripDto } from "./active-trip-dto";

export interface DashboardSummaryDto {
  totalTrips: number;
  completedTrips: number;
  activeTrips: number;
  overdueTrips: number;
  successRatePct: number;
  estimatedProfitThisMonth: number;
  actualProfitThisMonth: number;
  totalVessels: number;
  vesselsAtSea: number;
  vesselOccupancyPct: number;
  activeTrip: ActiveTripDto | null;
  generatedAt: string;
}
