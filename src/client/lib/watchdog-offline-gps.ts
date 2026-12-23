export type ClientGpsSignalState = "ONLINE" | "LEAVING_RANGE" | "OFFLINE";

export const GPS_WARNING_DISTANCE_KM = 12;
export const GPS_OFFLINE_DISTANCE_KM = 15;
export const GPS_MIN_INTERVAL_MS = 5 * 60 * 1000;
export const GPS_MIN_DISTANCE_M = 200;

export interface OfflineGpsQueueItem {
  latitude: number;
  longitude: number;
  recordedAt: string;
}

export interface RecordTripGpsResponse {
  tripId: number;
  savedCount: number;
  skippedDuplicatesCount: number;
  zoneState: "ONLINE" | "LEAVING_RANGE" | "OFFLINE_SYNC";
  distanceFromPortKm: number | null;
  lastKnownGps: {
    gpsLogId: number;
    tripId: number;
    latitude: number;
    longitude: number;
    recordedAt: string;
    googleMapsUrl: string;
  };
}

export interface TriggerWatchdogResponse {
  alertId: number;
  tripId: number;
  tripStatus: "OVERDUE";
  resolutionStatus: "OPEN" | "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  isSimulated: boolean;
  deduplicated: boolean;
  triggeredAt: string;
  weatherSummary: {
    weatherId: number;
    waveHeightM: number;
    windSpeedKnots: number;
    safetyStatus: "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA";
  } | null;
  lastKnownGps: {
    gpsLogId: number;
    latitude: number;
    longitude: number;
    recordedAt: string;
    googleMapsUrl: string;
  } | null;
  telegramNotification: {
    notificationId: number;
    deliveryStatus: "SENT" | "FAILED";
    simulated: boolean;
    sentAt: string;
  } | null;
}

export interface ResolveWatchdogAlertResponse {
  alertId: number;
  tripId: number;
  resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  tripStatus: "COMPLETED" | "OVERDUE";
  verifiedByUserId: number;
  verifiedByName: string;
  verifiedAt: string;
  verificationNotes: string | null;
}

function queueStorageKey(tripId: number): string {
  return `jalanusa:gps_offline_queue:${tripId}`;
}

export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function classifyGpsSignalState(
  distanceFromPortKm: number | null,
  browserOnline: boolean,
): ClientGpsSignalState {
  if (!browserOnline) return "OFFLINE";
  if (distanceFromPortKm !== null && distanceFromPortKm >= GPS_OFFLINE_DISTANCE_KM) {
    return "OFFLINE";
  }
  if (distanceFromPortKm !== null && distanceFromPortKm >= GPS_WARNING_DISTANCE_KM) {
    return "LEAVING_RANGE";
  }
  return "ONLINE";
}

export function shouldRecordThrottledGps(
  previous: OfflineGpsQueueItem | null,
  next: { latitude: number; longitude: number; recordedAtMs: number },
): boolean {
  if (!previous) return true;
  const elapsedMs = next.recordedAtMs - new Date(previous.recordedAt).getTime();
  if (elapsedMs >= GPS_MIN_INTERVAL_MS) return true;
  const movedMeters =
    calculateDistanceKm(
      previous.latitude,
      previous.longitude,
      next.latitude,
      next.longitude,
    ) * 1000;
  return movedMeters >= GPS_MIN_DISTANCE_M;
}

export function getOfflineGpsQueue(tripId: number): OfflineGpsQueueItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(queueStorageKey(tripId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as OfflineGpsQueueItem[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineGps(
  tripId: number,
  point: OfflineGpsQueueItem,
): OfflineGpsQueueItem[] {
  const existing = getOfflineGpsQueue(tripId);
  const next = [...existing, point].slice(-100);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(queueStorageKey(tripId), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsers.
    }
  }
  return next;
}

export function clearOfflineGpsQueue(tripId: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(queueStorageKey(tripId));
  } catch {
    // Ignore storage errors.
  }
}

async function parseApiJson<T>(res: Response, fallbackMessage: string): Promise<T> {
  const body = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { message?: string };
  } | null;

  if (!res.ok || !body?.data) {
    throw new Error(body?.error?.message ?? fallbackMessage);
  }
  return body.data;
}

export async function postTripGpsSingle(
  tripId: number,
  payload: {
    latitude: number;
    longitude: number;
    recordedAt?: string;
    zoneState?: "ONLINE" | "LEAVING_RANGE" | "OFFLINE_SYNC";
  },
): Promise<RecordTripGpsResponse> {
  const res = await fetch(`/api/trips/${tripId}/gps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<RecordTripGpsResponse>(
    res,
    "Gagal menyimpan koordinat GPS ke server.",
  );
}

export async function postTripGpsBatch(
  tripId: number,
  points: OfflineGpsQueueItem[],
): Promise<RecordTripGpsResponse> {
  const res = await fetch(`/api/trips/${tripId}/gps`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      points,
      zoneState: "OFFLINE_SYNC",
    }),
  });
  return parseApiJson<RecordTripGpsResponse>(
    res,
    "Gagal menyinkronkan antrean GPS offline.",
  );
}

export async function postTriggerOverdueWatchdog(
  tripId: number,
  payload: {
    isSimulated?: boolean;
    overrideLat?: number;
    overrideLng?: number;
  } = { isSimulated: true },
): Promise<TriggerWatchdogResponse> {
  const res = await fetch(`/api/trips/${tripId}/watchdog/trigger`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<TriggerWatchdogResponse>(
    res,
    "Gagal memicu peringatan Overdue Watchdog.",
  );
}

export async function patchResolveWatchdogAlert(
  alertId: number,
  payload: {
    resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
    verificationNotes?: string;
  },
): Promise<ResolveWatchdogAlertResponse> {
  const res = await fetch(`/api/watchdog/alerts/${alertId}/resolve`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseApiJson<ResolveWatchdogAlertResponse>(
    res,
    "Gagal memverifikasi peringatan watchdog.",
  );
}
