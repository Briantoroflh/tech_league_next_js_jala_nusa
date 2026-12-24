import type { HazardEventDto } from "./hazard-event-dto";

export interface ScanHazardsResultDto {
  scannedAt: string;
  bmkgStatus: "OK" | "NO_HAZARD" | "UNAVAILABLE";
  bmkgMessage: string;
  extremeWaveZonesFound: number;
  createdEventsCount: number;
  createdEvents: HazardEventDto[];
}
