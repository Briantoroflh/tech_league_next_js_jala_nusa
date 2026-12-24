import type { DashboardSummaryDto } from "./dashboard-summary-dto";
import type { TripStatus } from "../model/trip-model";

export interface OfficerGpsPointDto {
  gpsLogId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
  googleMapsUrl: string;
}

export interface OfficerOverdueAlertDto {
  alertId: number;
  tripId: number;
  tripCode: string;
  vesselId: number;
  vesselName: string;
  captainName: string;
  departurePortName: string;
  targetZoneCode: string;
  targetZoneName: string;
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  overdueMinutes: number;
  resolutionStatus: "OPEN" | "ESCALATED_SAR";
  isSimulated: boolean;
  triggeredAt: string;
  verificationNotes: string | null;
  weather: {
    waveHeightM: number;
    windSpeedKnots: number;
    safetyStatus: "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA";
  };
  lastKnownGps: OfficerGpsPointDto | null;
  estimatedNetProfit: number;
}

export interface OfficerActiveVoyageDto {
  tripId: number;
  tripCode: string;
  status: TripStatus;
  vesselId: number;
  vesselName: string;
  captainName: string;
  departurePortId: number;
  departurePortName: string;
  targetZoneId: number;
  targetZoneCode: string;
  targetZoneName: string;
  targetFishes: string[];
  plannedDepartureAt: string;
  estimatedReturnAt: string;
  overdueToleranceMinutes: number;
  progressPct: number;
  minutesUntilEta: number;
  overdueMinutes: number;
  estimatedNetProfit: number;
  checklistReadyCount: number;
  checklistTotalCount: number;
  lastKnownGps: OfficerGpsPointDto | null;
  activeAlertId: number | null;
  activeAlertStatus: "OPEN" | "ESCALATED_SAR" | null;
}

export interface OfficerTelegramLogDto {
  notificationId: number;
  tripId: number;
  tripCode: string;
  vesselName: string;
  captainName: string;
  notificationType: "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT";
  deliveryStatus: "SENT" | "FAILED";
  externalMessageId: string | null;
  sentAt: string;
}

export interface OfficerResolvedAlertDto {
  alertId: number;
  tripId: number;
  tripCode: string;
  vesselName: string;
  captainName: string;
  resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  isSimulated: boolean;
  triggeredAt: string;
  verifiedAt: string | null;
  verifiedByName: string | null;
  verificationNotes: string | null;
}

export interface OfficerCompletedTripAuditDto {
  tripId: number;
  tripCode: string;
  vesselName: string;
  captainName: string;
  departurePortName: string;
  targetZoneCode: string;
  targetZoneName: string;
  actualReturnAt: string;
  checkedInByName: string;
  isOfficerOverride: boolean;
  estimatedNetProfit: number;
  actualProfit: number;
  profitDelta: number;
}

export interface OfficerFleetReadinessDto {
  totalVessels: number;
  vesselsAtSea: number;
  vesselsDocked: number;
  ports: string[];
}

export interface OfficerOverviewDto {
  summary: DashboardSummaryDto;
  overdueAlerts: OfficerOverdueAlertDto[];
  activeVoyages: OfficerActiveVoyageDto[];
  recentTelegramLogs: OfficerTelegramLogDto[];
  recentResolvedAlerts: OfficerResolvedAlertDto[];
  recentCompletedTrips: OfficerCompletedTripAuditDto[];
  fleetReadiness: OfficerFleetReadinessDto;
  generatedAt: string;
}
