export type HazardType =
  | "TSUNAMI_EARTHQUAKE"
  | "EARTHQUAKE"
  | "EXTREME_WAVE";

export type HazardSeverity = "WASPADA" | "SIAGA" | "AWAS";
export type HazardSource = "BMKG" | "MARINE_WEATHER" | "SIMULATION";
export type ExposureResponseStatus = "PENDING" | "SAFE" | "SOS";

export interface EvacuationGuidanceData {
  code: "MOVE_TO_DEEP_SEA" | "EVACUATE_HIGH_GROUND" | "SEEK_SAFE_WATERS";
  title: string;
  summary: string;
  steps: string[];
  disclaimer: string;
}

export interface HazardLastGpsData {
  latitude: number;
  longitude: number;
  recordedAt: string;
  googleMapsUrl: string;
}

export interface HazardExposureData {
  hazardEventId: number;
  tripId: number;
  tripCode: string;
  vesselId: number;
  vesselName: string;
  captainId: number;
  captainName: string;
  departurePortName: string;
  targetZoneCode: string;
  targetZoneName: string;
  distanceKm: number;
  positionSource: "LAST_GPS" | "TARGET_ZONE";
  guidanceCode: "MOVE_TO_DEEP_SEA" | "EVACUATE_HIGH_GROUND" | "SEEK_SAFE_WATERS";
  guidance: EvacuationGuidanceData;
  responseStatus: ExposureResponseStatus;
  respondedAt: string | null;
  respondedByName: string | null;
  responseLat: number | null;
  responseLng: number | null;
  responseNotes: string | null;
  lastKnownGps: HazardLastGpsData | null;
  isSignalLost: boolean;
}

export interface HazardEventData {
  hazardEventId: number;
  hazardType: HazardType;
  severity: HazardSeverity;
  source: HazardSource;
  title: string;
  description: string;
  magnitude: number | null;
  depthKm: number | null;
  waveHeightM: number | null;
  epicenterLat: number;
  epicenterLng: number;
  epicenterMapsUrl: string;
  radiusKm: number;
  hasTsunamiPotential: boolean;
  isSimulated: boolean;
  status: "ACTIVE" | "RESOLVED";
  telegramDeliveryStatus: "SENT" | "FAILED" | null;
  occurredAt: string;
  createdAt: string;
  resolvedAt: string | null;
  exposures: HazardExposureData[];
  counts: {
    totalAffected: number;
    safeCount: number;
    sosCount: number;
    pendingCount: number;
  };
}

export interface MyActiveHazardData {
  event: Omit<HazardEventData, "exposures" | "counts">;
  tripId: number | null;
  tripCode: string | null;
  vesselName: string | null;
  distanceKm: number | null;
  guidance: EvacuationGuidanceData;
  responseStatus: ExposureResponseStatus | null;
  respondedAt: string | null;
  lastKnownGps: HazardLastGpsData | null;
}

export interface HazardDashboardData {
  activeEvents: HazardEventData[];
  recentResolvedEvents: HazardEventData[];
  myActiveHazard: MyActiveHazardData | null;
  checkedAt: string;
}

export interface ScanHazardsResponse {
  scannedAt: string;
  bmkgStatus: "OK" | "NO_HAZARD" | "UNAVAILABLE";
  bmkgMessage: string;
  extremeWaveZonesFound: number;
  createdEventsCount: number;
  createdEvents: HazardEventData[];
}

export interface RespondHazardResponse {
  hazardEventId: number;
  tripId: number;
  responseStatus: ExposureResponseStatus;
  respondedAt: string;
  respondedByName: string;
  gpsRecorded: boolean;
  telegramNotified: boolean;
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

export async function fetchActiveHazards(): Promise<HazardDashboardData> {
  const res = await fetch("/api/hazards/active", { cache: "no-store" });
  return parseApiJson<HazardDashboardData>(res);
}

export async function postScanHazards(): Promise<ScanHazardsResponse> {
  const res = await fetch("/api/hazards/scan", { method: "POST" });
  return parseApiJson<ScanHazardsResponse>(res);
}

export async function postSimulateHazard(
  body: {
    hazardType: "TSUNAMI_EARTHQUAKE" | "EXTREME_WAVE";
    magnitude?: number;
    waveHeightM?: number;
  } = { hazardType: "TSUNAMI_EARTHQUAKE" },
): Promise<HazardEventData> {
  const res = await fetch("/api/hazards/simulate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson<HazardEventData>(res);
}

export async function postRespondHazard(
  hazardEventId: number,
  body: {
    tripId: number;
    responseStatus: "SAFE" | "SOS";
    latitude?: number;
    longitude?: number;
    notes?: string;
  },
): Promise<RespondHazardResponse> {
  const res = await fetch(`/api/hazards/${hazardEventId}/respond`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return parseApiJson<RespondHazardResponse>(res);
}

export async function patchResolveHazard(
  hazardEventId: number,
): Promise<HazardEventData> {
  const res = await fetch(`/api/hazards/${hazardEventId}/resolve`, {
    method: "PATCH",
  });
  return parseApiJson<HazardEventData>(res);
}
