import type { TripStatus } from "../model/trip-model";
import type { TripChecklistItemDto } from "./checklist-item-dto";

export interface TripGpsPointDto {
  gpsLogId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface TripOverdueAlertDto {
  alertId: number;
  resolutionStatus: "OPEN" | "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  isSimulated: boolean;
  triggeredAt: string;
  waveHeightM: number;
  windSpeedKnots: number;
  safetyStatus: "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA";
  verificationNotes: string | null;
}

export interface TripTelegramLogDto {
  notificationId: number;
  notificationType: "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT";
  deliveryStatus: "SENT" | "FAILED";
  externalMessageId: string | null;
  sentAt: string;
}

export interface ActiveTripDto {
  tripId: number;
  tripCode: string;
  status: TripStatus;
  vesselId: number;
  vesselName: string;
  captainId: number;
  captainName: string;
  departurePortId: number;
  departurePortName: string;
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
  estimatedGrossRevenue: number;
  estimatedNetProfit: number;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  overdueToleranceMinutes: number;
  progressPct: number;
  checklist: TripChecklistItemDto[];
  lastKnownGps: TripGpsPointDto | null;
  overdueAlert: TripOverdueAlertDto | null;
  telegramLogs: TripTelegramLogDto[];
  createdAt: string;
}
