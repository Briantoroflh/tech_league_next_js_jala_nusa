export interface ZoneCalibrationDto {
  zoneId: number;
  completedTripsCount: number;
  avgActualProfit: number | null;
  avgEstimatedNetProfit: number | null;
  calibrationFactor: number;
}
