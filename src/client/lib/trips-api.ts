export type TripStatus =
  | "DRAFT"
  | "APPROVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "OVERDUE"
  | "CANCELLED";

export type ChecklistCategory = "BEKAL" | "ALAT_TANGKAP" | "KESELAMATAN";

export interface TripChecklistItem {
  itemId: number;
  itemName: string;
  category: ChecklistCategory;
  isChecked: boolean;
  checkedAt: string | null;
}

export interface TripGpsPoint {
  gpsLogId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface TripOverdueAlert {
  alertId: number;
  resolutionStatus: "OPEN" | "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  isSimulated: boolean;
  triggeredAt: string;
  waveHeightM: number;
  windSpeedKnots: number;
  safetyStatus: "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA";
  verificationNotes: string | null;
}

export interface TripTelegramLog {
  notificationId: number;
  notificationType: "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT";
  deliveryStatus: "SENT" | "FAILED";
  externalMessageId: string | null;
  sentAt: string;
}

export interface ActiveTripData {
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
  checklist: TripChecklistItem[];
  lastKnownGps: TripGpsPoint | null;
  overdueAlert: TripOverdueAlert | null;
  telegramLogs: TripTelegramLog[];
  createdAt: string;
}

export interface UpdateChecklistResponse {
  tripId: number;
  updatedCount: number;
  readyCount: number;
  totalCount: number;
  checklist: TripChecklistItem[];
}

export interface CheckinTripResponse {
  tripId: number;
  status: "COMPLETED";
  checkedInByUserId: number;
  checkedInByName: string;
  checkedInByRole: "NELAYAN" | "PETUGAS_DERMAGA";
  isOfficerOverride: boolean;
  actualReturnAt: string;
  actualProfit: number;
  estimatedNetProfit: number;
  profitDelta: number;
  closedAlertsCount: number;
  calibrationTriggered: boolean;
  telegramNotification: {
    notificationId: number;
    deliveryStatus: "SENT" | "FAILED";
    simulated: boolean;
    sentAt: string;
  } | null;
}

export interface TripListItem {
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

export interface TripListResponse {
  items: TripListItem[];
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface TripDetailData {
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
  checklist: TripChecklistItem[];
  gpsLogs: TripGpsPoint[];
  overdueAlerts: TripOverdueAlert[];
  telegramLogs: TripTelegramLog[];
  createdAt: string;
}

export interface DashboardSummaryData {
  totalTrips: number;
  completedTrips: number;
  activeTrips: number;
  overdueTrips: number;
  successRatePct: number;
  estimatedProfitThisMonth: number;
  actualProfitThisMonth: number;
  totalVessels: number;
  vesselsAtSea: number;
  vesselOccupancyPct: number;
  activeTrip: ActiveTripData | null;
  generatedAt: string;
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

export async function fetchActiveTrip(
  vesselId?: number,
): Promise<ActiveTripData | null> {
  const query = vesselId ? `?vesselId=${vesselId}` : "";
  const res = await fetch(`/api/trips/active${query}`, {
    cache: "no-store",
  });
  return parseApiJson<ActiveTripData | null>(res);
}

export async function patchTripChecklist(
  tripId: number,
  body: { itemId: number; isChecked: boolean } | { markAllReady: boolean },
): Promise<UpdateChecklistResponse> {
  const res = await fetch(`/api/trips/${tripId}/checklist`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson<UpdateChecklistResponse>(res);
}

export async function postTripCheckin(
  tripId: number,
  actualProfit: number,
): Promise<CheckinTripResponse> {
  const res = await fetch(`/api/trips/${tripId}/checkin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actualProfit }),
  });
  return parseApiJson<CheckinTripResponse>(res);
}

export async function fetchTripsList(params: {
  range?: "30" | "90" | "all";
  vesselId?: number;
  status?: TripStatus;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<TripListResponse> {
  const search = new URLSearchParams();
  if (params.range) search.set("range", params.range);
  if (params.vesselId) search.set("vesselId", String(params.vesselId));
  if (params.status) search.set("status", params.status);
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(params.pageSize));

  const res = await fetch(`/api/trips?${search.toString()}`, {
    cache: "no-store",
  });
  return parseApiJson<TripListResponse>(res);
}

export async function fetchTripDetail(tripId: number): Promise<TripDetailData> {
  const res = await fetch(`/api/trips/${tripId}`, {
    cache: "no-store",
  });
  return parseApiJson<TripDetailData>(res);
}

export async function fetchDashboardSummary(): Promise<DashboardSummaryData> {
  const res = await fetch("/api/dashboard/summary", {
    cache: "no-store",
  });
  return parseApiJson<DashboardSummaryData>(res);
}

export type TripInsightSeverity = "negative" | "warning" | "positive";

export interface TripInsightItem {
  severity: TripInsightSeverity;
  headline: string;
  detail: string;
}

export interface TripInsightResponse {
  mode: "OVERALL" | "SINGLE_TRIP";
  tripId: number | null;
  tripCode: string | null;
  source: "LLM" | "CACHE" | "FALLBACK";
  modelName: string | null;
  generatedAt: string;
  items: TripInsightItem[];
}

export async function fetchTripInsights(params?: {
  tripId?: number;
  refresh?: boolean;
}): Promise<TripInsightResponse> {
  const search = new URLSearchParams();
  if (params?.tripId) search.set("tripId", String(params.tripId));
  if (params?.refresh) search.set("refresh", "true");
  const qs = search.toString();
  const res = await fetch(`/api/trips/insights${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  return parseApiJson<TripInsightResponse>(res);
}
