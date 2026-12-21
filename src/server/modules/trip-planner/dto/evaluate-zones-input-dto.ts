export interface EvaluateZonesInputDto {
  vesselId: number;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  durationHours: number;
  simulateStorm?: boolean;
  month?: number;
}
