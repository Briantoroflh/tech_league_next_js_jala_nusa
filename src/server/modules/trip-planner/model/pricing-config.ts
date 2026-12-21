export const DEFAULT_FUEL_PRICE_PER_LITER = 10_000;
export const DEFAULT_ICE_PRICE_PER_KG = 1_400;
export const MIN_EFFECTIVE_FUEL_CONSUMPTION_L_PER_KM = 0.25;
export const TRIP_CALC_CACHE_TTL_MS = 90 * 1000; // 90 detik (range 60–120 detik)

export interface TripPricingConfig {
  fuelPricePerLiter: number;
  icePricePerKg: number;
}

function parsePositiveEnvNumber(rawValue: string | undefined, fallback: number): number {
  if (!rawValue) return fallback;
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.round(parsed);
}

export function getTripPricingConfig(): TripPricingConfig {
  return {
    fuelPricePerLiter: parsePositiveEnvNumber(
      process.env.FUEL_PRICE_PER_LITER,
      DEFAULT_FUEL_PRICE_PER_LITER,
    ),
    icePricePerKg: parsePositiveEnvNumber(
      process.env.ICE_PRICE_PER_KG,
      DEFAULT_ICE_PRICE_PER_KG,
    ),
  };
}
