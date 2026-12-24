import type {
  EvacuationGuidance,
  EvacuationGuidanceCode,
  ExposureResponseStatus,
  HazardSeverity,
  HazardSource,
  HazardStatus,
  HazardType,
  PositionSource,
} from "../model/hazard-model";

export interface HazardLastGpsDto {
  latitude: number;
  longitude: number;
  recordedAt: string;
  googleMapsUrl: string;
}

export interface HazardExposureDto {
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
  positionSource: PositionSource;
  guidanceCode: EvacuationGuidanceCode;
  guidance: EvacuationGuidance;
  responseStatus: ExposureResponseStatus;
  respondedAt: string | null;
  respondedByName: string | null;
  responseLat: number | null;
  responseLng: number | null;
  responseNotes: string | null;
  lastKnownGps: HazardLastGpsDto | null;
  isSignalLost: boolean;
}

export interface HazardEventDto {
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
  status: HazardStatus;
  telegramDeliveryStatus: "SENT" | "FAILED" | null;
  occurredAt: string;
  createdAt: string;
  resolvedAt: string | null;
  exposures: HazardExposureDto[];
  counts: {
    totalAffected: number;
    safeCount: number;
    sosCount: number;
    pendingCount: number;
  };
}

export interface MyActiveHazardDto {
  event: Omit<HazardEventDto, "exposures" | "counts">;
  tripId: number | null;
  tripCode: string | null;
  vesselName: string | null;
  distanceKm: number | null;
  guidance: EvacuationGuidance;
  responseStatus: ExposureResponseStatus | null;
  respondedAt: string | null;
  lastKnownGps: HazardLastGpsDto | null;
}

export interface HazardDashboardDto {
  activeEvents: HazardEventDto[];
  recentResolvedEvents: HazardEventDto[];
  myActiveHazard: MyActiveHazardDto | null;
  checkedAt: string;
}
