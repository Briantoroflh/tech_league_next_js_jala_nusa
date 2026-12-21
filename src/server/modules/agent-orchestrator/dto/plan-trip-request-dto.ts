export interface PlanTripRequestDto {
  vesselId: number;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  simulateStorm?: boolean;
}
