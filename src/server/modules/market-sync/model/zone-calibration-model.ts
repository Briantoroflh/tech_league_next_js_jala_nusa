export const CALIBRATION_MIN_FACTOR = 0.7;
export const CALIBRATION_MAX_FACTOR = 1.35;
export const CALIBRATION_PREV_WEIGHT = 0.65;
export const CALIBRATION_NEW_WEIGHT = 0.35;
export const DEFAULT_CALIBRATION_FACTOR = 1;

export interface ZoneCalibrationRecord {
  zoneId: number;
  completedTripsCount: number;
  avgActualProfit: string | null;
  avgEstimatedNetProfit: string | null;
}

export function clampCalibrationFactor(value: number): number {
  return Math.min(CALIBRATION_MAX_FACTOR, Math.max(CALIBRATION_MIN_FACTOR, value));
}

export function computeCalibrationFactor(
  avgActualProfit: number | null,
  avgEstimatedNetProfit: number | null,
  previousFactor: number = DEFAULT_CALIBRATION_FACTOR,
): number {
  if (
    avgActualProfit === null ||
    avgEstimatedNetProfit === null ||
    !Number.isFinite(avgActualProfit) ||
    !Number.isFinite(avgEstimatedNetProfit) ||
    avgEstimatedNetProfit <= 0
  ) {
    return DEFAULT_CALIBRATION_FACTOR;
  }

  const ratio = clampCalibrationFactor(avgActualProfit / avgEstimatedNetProfit);
  const smoothed =
    CALIBRATION_PREV_WEIGHT * previousFactor + CALIBRATION_NEW_WEIGHT * ratio;

  return Number(clampCalibrationFactor(smoothed).toFixed(4));
}
