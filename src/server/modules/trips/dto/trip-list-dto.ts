import type { TripStatus } from "../model/trip-model";

export interface TripListItemDto {
  tripId: number;
  tripCode: string;
  status: TripStatus;
  vesselId: number;
  vesselName: string;
  captainName: string;
  departurePortName: string;
  targetZoneCode: string;
  targetZoneName: string;
  targetFishes: string[];
  fuelLiters: number;
  iceKg: number;
  distanceKm: number;
  durationLabel: string;
  estimatedGrossRevenue: number;
  estimatedNetProfit: number;
  actualProfit: number | null;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  actualReturnAt: string | null;
  hasOverdueAlert: boolean;
  createdAt: string;
}

export interface TripListResponseDto {
  items: TripListItemDto[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}
