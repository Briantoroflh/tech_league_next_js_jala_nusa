import type {
  IntegrationHealthState,
  IntegrationStatusDto,
  SystemStatusResponseDto,
} from "./dto/system-status-response-dto";
import type { SafetyStatus, ZoneWeatherDto } from "./dto/zone-weather-dto";
import type {
  WeatherDataSource,
  ZonesWeatherResponseDto,
} from "./dto/zones-weather-response-dto";

export type {
  IntegrationHealthState,
  IntegrationStatusDto,
  SafetyStatus,
  SystemStatusResponseDto,
  WeatherDataSource,
  ZonesWeatherResponseDto,
  ZoneWeatherDto,
};

export interface GetZonesWithWeatherOptions {
  simulateStorm?: boolean;
  refresh?: boolean;
}

export interface MarineWeatherModuleContract {
  getZonesWithWeather(
    options?: GetZonesWithWeatherOptions,
  ): Promise<ZonesWeatherResponseDto>;
  getLatestWeatherByZoneId(
    zoneId: number,
    simulateStorm?: boolean,
  ): Promise<ZoneWeatherDto | null>;
  getSystemStatus(): Promise<SystemStatusResponseDto>;
}
