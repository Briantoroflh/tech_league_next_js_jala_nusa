import "server-only";

import type {
  FishingZoneDto,
  FishingZonesModuleContract,
} from "@/server/modules/fishing-zones/contract";
import type {
  MarineWeatherModuleContract,
  SafetyStatus,
  ZoneWeatherDto,
} from "@/server/modules/marine-weather/contract";
import type {
  MarketSyncModuleContract,
  ZoneCalibrationDto,
} from "@/server/modules/market-sync/contract";
import type { VesselModuleContract } from "@/server/modules/vessels/contract";
import type {
  EvaluateZonesInputDto,
  EvaluateZonesResponseDto,
  TripPlannerModuleContract,
  ZoneEvaluationDto,
} from "./contract";
import {
  calculateHaversineDistanceKm,
  computeReturnEta,
} from "./model/haversine";
import {
  getTripPricingConfig,
  MIN_EFFECTIVE_FUEL_CONSUMPTION_L_PER_KM,
  TRIP_CALC_CACHE_TTL_MS,
} from "./model/pricing-config";
import { TripPlannerModuleError } from "./model/trip-planner-error";

const DEFAULT_FALLBACK_PRICE_PER_KG = 24_000;
const DEFAULT_FALLBACK_CATCH_KG = 30;
const DEFAULT_CALIBRATION_FACTOR = 1;

interface CachedEvaluationEntry {
  expiresAt: number;
  value: EvaluateZonesResponseDto;
}

function deriveZoneMetrics(zone: FishingZoneDto): {
  targets: string[];
  tpiPricePerKg: number;
  baseCatchKg: number;
} {
  if (zone.fishes.length === 0) {
    return {
      targets: [],
      tpiPricePerKg: DEFAULT_FALLBACK_PRICE_PER_KG,
      baseCatchKg: DEFAULT_FALLBACK_CATCH_KG,
    };
  }

  const targets = zone.fishes.map((fish) => fish.commonName);
  const totalPrice = zone.fishes.reduce((sum, fish) => sum + fish.pricePerKg, 0);
  const totalBaseCatch = zone.fishes.reduce(
    (sum, fish) => sum + fish.baselineCatchKg,
    0,
  );

  return {
    targets,
    tpiPricePerKg: Math.round(totalPrice / zone.fishes.length),
    baseCatchKg: Math.round(totalBaseCatch / zone.fishes.length),
  };
}

export class TripPlannerService implements TripPlannerModuleContract {
  private readonly cache = new Map<string, CachedEvaluationEntry>();

  constructor(
    private readonly vesselModule: VesselModuleContract,
    private readonly marketSyncModule: MarketSyncModuleContract,
    private readonly marineWeatherModule: MarineWeatherModuleContract,
    private readonly fishingZonesModule: FishingZonesModuleContract,
  ) {}

  async evaluateZones(
    input: EvaluateZonesInputDto,
  ): Promise<EvaluateZonesResponseDto> {
    const simulateStorm = Boolean(input.simulateStorm);
    const resolvedMonth = input.month ?? new Date().getMonth() + 1;
    const cacheKey = `trip:calc:${input.vesselId}:${input.fuelLiters}:${input.iceKg}:${input.departureTime}:${input.durationHours}:${simulateStorm ? 1 : 0}:${resolvedMonth}`;

    const cachedEntry = this.cache.get(cacheKey);
    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      return {
        ...cachedEntry.value,
        cached: true,
      };
    }

    const vessel = await this.vesselModule.getVesselById(input.vesselId);
    if (!vessel) {
      throw new TripPlannerModuleError(
        404,
        "VESSEL_NOT_FOUND",
        `Profil kapal dengan ID ${input.vesselId} tidak ditemukan`,
      );
    }

    const [zonesPayload, marketPayload, weatherPayload] = await Promise.all([
      this.fishingZonesModule.listZonesWithRotatedFish(
        vessel.homePort.portId,
        resolvedMonth,
      ),
      this.marketSyncModule.getLatestPrices(
        vessel.homePort.portId,
        undefined,
        resolvedMonth,
      ),
      this.marineWeatherModule.getZonesWithWeather({ simulateStorm }),
    ]);

    const pricing = getTripPricingConfig();
    const effectiveConsumption = Math.max(
      MIN_EFFECTIVE_FUEL_CONSUMPTION_L_PER_KM,
      vessel.fuelConsumptionLPerKm,
    );

    const maxRadiusKm = Math.floor(
      input.fuelLiters / (effectiveConsumption * 2),
    );
    const iceFactor = Math.min(1.15, 0.75 + (input.iceKg / 50) * 0.25);
    const fuelCost = Math.round(input.fuelLiters * pricing.fuelPricePerLiter);
    const iceCost = Math.round(input.iceKg * pricing.icePricePerKg);
    const returnEta = computeReturnEta(
      input.departureTime,
      input.durationHours,
    );

    const calibrationByZoneId = new Map<number, ZoneCalibrationDto>();
    for (const cal of marketPayload.calibrations) {
      calibrationByZoneId.set(cal.zoneId, cal);
    }

    const weatherByZoneId = new Map<number, ZoneWeatherDto>();
    for (const weather of weatherPayload.zones) {
      weatherByZoneId.set(weather.zoneId, weather);
    }

    const evaluations: ZoneEvaluationDto[] = zonesPayload.zones.map((zone) => {
      const distanceKm = calculateHaversineDistanceKm(
        vessel.homePort.latitude,
        vessel.homePort.longitude,
        zone.centerLat,
        zone.centerLng,
      );
      const reachable = distanceKm <= maxRadiusKm;
      const requiredFuelLiters = Math.ceil(
        distanceKm * effectiveConsumption * 2,
      );

      const weather = weatherByZoneId.get(zone.zoneId);
      const waveHeightM = weather?.waveHeightM ?? 0;
      const windSpeedKnots = weather?.windSpeedKnots ?? 0;
      const safetyStatus: SafetyStatus = weather?.safetyStatus ?? "HIJAU_AMAN";
      const blockedByDanger = safetyStatus === "MERAH_BAHAYA";

      const calibration = calibrationByZoneId.get(zone.zoneId);
      const calibrationFactor =
        calibration?.calibrationFactor ?? DEFAULT_CALIBRATION_FACTOR;
      const calibrationPct = Math.round((calibrationFactor - 1) * 100);
      const completedTripsCount = calibration?.completedTripsCount ?? 0;

      const { targets, tpiPricePerKg, baseCatchKg } = deriveZoneMetrics(zone);
      const catchKg = Math.min(
        vessel.boxCapacityKg,
        Math.round(baseCatchKg * iceFactor * calibrationFactor),
      );
      const grossIncome = catchKg * tpiPricePerKg;
      const netProfit = grossIncome - fuelCost - iceCost;

      return {
        zoneId: zone.zoneId,
        zoneCode: zone.zoneCode,
        zoneName: zone.zoneName,
        centerLat: zone.centerLat,
        centerLng: zone.centerLng,
        distanceKm,
        targets,
        tpiPricePerKg,
        baseCatchKg,
        reachable,
        requiredFuelLiters,
        blockedByDanger,
        waveHeightM,
        windSpeedKnots,
        safetyStatus,
        catchKg,
        grossIncome,
        fuelCost,
        iceCost,
        netProfit,
        calibrationFactor,
        calibrationPct,
        completedTripsCount,
      };
    });

    const eligibleZones = evaluations.filter(
      (zone) => zone.reachable && !zone.blockedByDanger,
    );
    const recommendedZone =
      eligibleZones.length > 0
        ? eligibleZones.reduce((best, candidate) =>
            candidate.netProfit > best.netProfit ? candidate : best,
          )
        : null;

    const response: EvaluateZonesResponseDto = {
      vesselId: vessel.vesselId,
      vesselName: vessel.vesselName,
      homePortName: vessel.homePort.portName,
      homePortLat: vessel.homePort.latitude,
      homePortLng: vessel.homePort.longitude,
      fuelLiters: input.fuelLiters,
      iceKg: input.iceKg,
      fuelPricePerLiter: pricing.fuelPricePerLiter,
      icePricePerKg: pricing.icePricePerKg,
      departureTime: input.departureTime,
      durationHours: input.durationHours,
      returnEta,
      maxRadiusKm,
      simulateStorm,
      recommendedZoneId: recommendedZone?.zoneId ?? null,
      zones: evaluations,
      cached: false,
      calculatedAt: new Date().toISOString(),
    };

    this.cache.set(cacheKey, {
      expiresAt: Date.now() + TRIP_CALC_CACHE_TTL_MS,
      value: response,
    });

    return response;
  }
}
