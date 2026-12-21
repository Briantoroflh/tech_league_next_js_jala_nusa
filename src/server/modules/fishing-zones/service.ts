import "server-only";

import type {
  FishingZoneDto,
  FishingZonesModuleContract,
  ZoneFishDto,
  ZoneListResponseDto,
} from "./contract";
import {
  computeDestinationPoint,
  detectSeaBearing,
  ZONE_POLAR_OFFSETS,
} from "./model/sea-bearing-detector";
import {
  deterministicShuffle,
  FISH_PER_ZONE_COUNT,
  getRotationWindow,
  ZONE_FISH_ROTATION_MINUTES,
} from "./model/zone-fish-rotation";
import type { FishingZonesRepository } from "./repository";

const DEFAULT_FISH_PRICE_PER_KG = 24_000;
const DEFAULT_BASELINE_CATCH_KG = 30;

export class FishingZonesService implements FishingZonesModuleContract {
  constructor(private readonly repository: FishingZonesRepository) {}

  async listZonesWithRotatedFish(
    portId?: number,
    month?: number,
  ): Promise<ZoneListResponseDto> {
    const resolvedMonth = month ?? new Date().getMonth() + 1;
    const window = getRotationWindow();

    const [zones, fishPool, priceMap, seasonCatchMap, port] = await Promise.all([
      this.repository.findAllZones(),
      this.repository.findAllFishSpecies(),
      this.repository.findLatestPrices(portId),
      this.repository.findSeasonBaselineCatches(resolvedMonth),
      portId !== undefined
        ? this.repository.findPortById(portId)
        : Promise.resolve(null),
    ]);

    const portLat = port ? Number(port.latitude) : NaN;
    const portLng = port ? Number(port.longitude) : NaN;
    const hasValidPortCoords =
      Number.isFinite(portLat) && Number.isFinite(portLng);

    const seaBearing =
      port && hasValidPortCoords
        ? await detectSeaBearing(
            portLat,
            portLng,
            port.portName,
            `port:${port.portId}:${portLat.toFixed(4)},${portLng.toFixed(4)}`,
          )
        : null;

    const shuffledPool = deterministicShuffle(
      fishPool,
      `zone-fish:${window.bucket}:global`,
    );

    const mappedZones: FishingZoneDto[] = zones.map((zone, zoneIdx) => {
      const fishes: ZoneFishDto[] = [];

      if (shuffledPool.length > 0) {
        const pickCount = Math.min(FISH_PER_ZONE_COUNT, shuffledPool.length);
        const startIdx = (zoneIdx * pickCount) % shuffledPool.length;

        for (let offset = 0; offset < pickCount; offset += 1) {
          const picked = shuffledPool[(startIdx + offset) % shuffledPool.length];
          const pricePerKg =
            priceMap.get(picked.fishId) ?? DEFAULT_FISH_PRICE_PER_KG;
          const baselineCatchKg =
            seasonCatchMap.get(`${zone.zoneId}:${picked.fishId}`) ??
            DEFAULT_BASELINE_CATCH_KG;

          fishes.push({
            fishId: picked.fishId,
            commonName: picked.commonName,
            pricePerKg,
            baselineCatchKg,
          });
        }
      }

      let centerLat = Number(zone.centerLat);
      let centerLng = Number(zone.centerLng);

      if (seaBearing && hasValidPortCoords) {
        const polar =
          ZONE_POLAR_OFFSETS[zoneIdx] ?? {
            distanceKm: 12 + zoneIdx * 12,
            angleOffsetDeg: 0,
          };
        const point = computeDestinationPoint(
          portLat,
          portLng,
          polar.distanceKm,
          seaBearing.bearingDeg + polar.angleOffsetDeg,
        );
        centerLat = point.lat;
        centerLng = point.lng;
      }

      return {
        zoneId: zone.zoneId,
        zoneCode: zone.zoneCode,
        zoneName: zone.zoneName,
        centerLat,
        centerLng,
        fishes,
      };
    });

    return {
      rotationIntervalMinutes: ZONE_FISH_ROTATION_MINUTES,
      rotationBucket: window.bucket,
      rotatedAt: window.rotatedAt,
      nextRotationAt: window.nextRotationAt,
      month: resolvedMonth,
      portId: port?.portId ?? portId ?? null,
      seaBearingDeg: seaBearing?.bearingDeg ?? null,
      seaBearingSource: seaBearing?.source ?? null,
      zones: mappedZones,
    };
  }
}
