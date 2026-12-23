export interface ScanOverdueResultDto {
  scannedAt: string;
  graceMinutes: number;
  candidatesCount: number;
  triggeredCount: number;
  deduplicatedCount: number;
  errorsCount: number;
  triggeredTripIds: number[];
}
