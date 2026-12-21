import type { FishingZoneDto } from "./fishing-zone-dto";

export interface ZoneListResponseDto {
  rotationIntervalMinutes: number;
  rotationBucket: number;
  rotatedAt: string;
  nextRotationAt: string;
  month: number;
  portId: number | null;
  seaBearingDeg: number | null;
  seaBearingSource: "open-meteo-marine" | "fallback" | null;
  zones: FishingZoneDto[];
}
