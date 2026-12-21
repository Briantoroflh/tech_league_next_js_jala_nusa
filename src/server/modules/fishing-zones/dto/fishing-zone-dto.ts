import type { ZoneFishDto } from "./zone-fish-dto";

export interface FishingZoneDto {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  fishes: ZoneFishDto[];
}
