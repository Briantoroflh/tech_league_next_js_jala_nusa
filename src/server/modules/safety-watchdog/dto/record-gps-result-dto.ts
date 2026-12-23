import type { GpsZoneState } from "../model/watchdog-model";

export interface GpsPointDto {
  gpsLogId: number;
  tripId: number;
  latitude: number;
  longitude: number;
  recordedAt: string;
  googleMapsUrl: string;
}

export interface RecordGpsResultDto {
  tripId: number;
  savedCount: number;
  skippedDuplicatesCount: number;
  zoneState: GpsZoneState;
  distanceFromPortKm: number | null;
  lastKnownGps: GpsPointDto;
  savedPoints: GpsPointDto[];
}
