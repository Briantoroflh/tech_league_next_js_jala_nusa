import type { WatchdogResolutionStatus } from "../model/watchdog-model";

export interface TriggerWatchdogResultDto {
  alertId: number;
  tripId: number;
  tripStatus: "OVERDUE";
  resolutionStatus: WatchdogResolutionStatus;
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
