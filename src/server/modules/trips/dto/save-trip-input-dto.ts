export interface SaveTripInputDto {
  vesselId: number;
  captainId: number;
  departurePortId: number;
  targetZoneId: number;
  targetFishNames: string[];
  fuelLiters: number;
  fuelPricePerLiter: number;
  iceKg: number;
  icePricePerKg: number;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  estimatedGrossRevenue: number;
}
