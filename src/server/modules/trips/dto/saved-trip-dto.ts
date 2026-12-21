export interface SavedTripDto {
  tripId: number;
  vesselId: number;
  captainId: number;
  departurePortId: number;
  targetZoneId: number;
  status: "APPROVED" | "IN_PROGRESS" | "COMPLETED" | "OVERDUE" | "CANCELLED" | "DRAFT";
  fuelLiters: number;
  iceKg: number;
  estimatedGrossRevenue: number;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  checklistCount: number;
  targetFishCount: number;
  createdAt: string;
}
