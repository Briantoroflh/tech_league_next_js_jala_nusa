import type { ZoneWeatherDto } from "./zone-weather-dto";

export type WeatherDataSource = "open-meteo" | "db-snapshot" | "fallback";

export interface ZonesWeatherResponseDto {
  source: WeatherDataSource;
  fetchedAt: string;
  isFallback: boolean;
  simulateStorm: boolean;
  zones: ZoneWeatherDto[];
}
