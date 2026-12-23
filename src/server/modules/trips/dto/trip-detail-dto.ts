import type {
  TripGpsPointDto,
  TripOverdueAlertDto,
  TripTelegramLogDto,
} from "./active-trip-dto";
import type { TripChecklistItemDto } from "./checklist-item-dto";
import type { TripStatus } from "../model/trip-model";

export interface TripDetailDto {
  tripId: number;
  tripCode: string;
  status: TripStatus;
  vesselId: number;
  vesselName: string;
  captainId: number;
  captainName: string;
  departurePortId: number;
  departurePortName: string;
  departurePortLat: number;
  departurePortLng: number;
  targetZoneId: number;
  targetZoneCode: string;
  targetZoneName: string;
  targetZoneLat: number;
  targetZoneLng: number;
  targetFishes: string[];
  fuelLiters: number;
  fuelPricePerLiter: number;
  iceKg: number;
  icePricePerKg: number;
  distanceKm: number;
  durationLabel: string;
  estimatedGrossRevenue: number;
  estimatedNetProfit: number;
  actualProfit: number | null;
  profitDelta: number | null;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  actualReturnAt: string | null;
  checkedInByName: string | null;
  overdueToleranceMinutes: number;
  checklist: TripChecklistItemDto[];
  gpsLogs: TripGpsPointDto[];
  overdueAlerts: TripOverdueAlertDto[];
  telegramLogs: TripTelegramLogDto[];
  createdAt: string;
}
