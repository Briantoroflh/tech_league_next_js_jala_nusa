import type { DashboardSummaryData, TripStatus } from "./trips-api";

export interface OfficerGpsPoint {
  gpsLogId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
  googleMapsUrl: string;
}

export interface OfficerOverdueAlert {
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
  lastKnownGps: OfficerGpsPoint | null;
  estimatedNetProfit: number;
}

export interface OfficerActiveVoyage {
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
  lastKnownGps: OfficerGpsPoint | null;
  activeAlertId: number | null;
  activeAlertStatus: "OPEN" | "ESCALATED_SAR" | null;
}

export interface OfficerTelegramLog {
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

export interface OfficerResolvedAlert {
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

export interface OfficerCompletedTripAudit {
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

export interface OfficerFleetReadiness {
  totalVessels: number;
  vesselsAtSea: number;
  vesselsDocked: number;
  ports: string[];
}

export interface OfficerOverviewData {
  summary: DashboardSummaryData;
  overdueAlerts: OfficerOverdueAlert[];
  activeVoyages: OfficerActiveVoyage[];
  recentTelegramLogs: OfficerTelegramLog[];
  recentResolvedAlerts: OfficerResolvedAlert[];
  recentCompletedTrips: OfficerCompletedTripAudit[];
  fleetReadiness: OfficerFleetReadiness;
  generatedAt: string;
}

export interface ScanOverdueResponse {
  scannedAt: string;
  graceMinutes: number;
  candidatesCount: number;
  triggeredCount: number;
  deduplicatedCount: number;
  errorsCount: number;
  triggeredTripIds: number[];
}

export interface ResolveAlertResponse {
  alertId: number;
  tripId: number;
  resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  tripStatus: "COMPLETED" | "OVERDUE";
  verifiedByUserId: number;
  verifiedByName: string;
  verifiedAt: string;
  verificationNotes: string | null;
}

export interface TriggerWatchdogResponse {
  alertId: number;
  tripId: number;
  tripStatus: "OVERDUE";
  resolutionStatus: "OPEN" | "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  isSimulated: boolean;
  deduplicated: boolean;
  triggeredAt: string;
}

async function parseApiJson<T>(res: Response): Promise<T> {
  const payload = (await res.json()) as {
    data?: T;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(payload.error?.message || `HTTP ${res.status}`);
  }
  return payload.data as T;
}

export async function fetchOfficerOverview(): Promise<OfficerOverviewData> {
  const res = await fetch("/api/dashboard/officer-overview", {
    cache: "no-store",
  });
  return parseApiJson<OfficerOverviewData>(res);
}

export async function postWatchdogScan(): Promise<ScanOverdueResponse> {
  const res = await fetch("/api/watchdog/scan", {
    method: "POST",
  });
  return parseApiJson<ScanOverdueResponse>(res);
}

export async function patchResolveWatchdogAlert(
  alertId: number,
  body: {
    resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
    verificationNotes?: string;
  },
): Promise<ResolveAlertResponse> {
  const res = await fetch(`/api/watchdog/alerts/${alertId}/resolve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson<ResolveAlertResponse>(res);
}

export async function postTriggerTripWatchdog(
  tripId: number,
  body: { isSimulated?: boolean } = { isSimulated: true },
): Promise<TriggerWatchdogResponse> {
  const res = await fetch(`/api/trips/${tripId}/watchdog/trigger`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson<TriggerWatchdogResponse>(res);
}
