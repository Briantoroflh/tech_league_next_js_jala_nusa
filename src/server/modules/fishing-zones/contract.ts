import type { FishingZoneDto } from "./dto/fishing-zone-dto";
import type { ZoneFishDto } from "./dto/zone-fish-dto";
import type { ZoneListResponseDto } from "./dto/zone-list-response-dto";

export type { FishingZoneDto, ZoneFishDto, ZoneListResponseDto };

export interface FishingZonesModuleContract {
  listZonesWithRotatedFish(
    portId?: number,
    month?: number,
  ): Promise<ZoneListResponseDto>;
}
