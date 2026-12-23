export const ACTIVE_WATCHDOG_TRIP_STATUSES = [
  "APPROVED",
  "IN_PROGRESS",
  "OVERDUE",
] as const;

export const OVERDUE_GRACE_MINUTES = 90;
export const ALERT_COOLDOWN_MS = 30 * 60 * 1000;
export const SIGNAL_WARNING_KM = 12;
export const SIGNAL_OFFLINE_KM = 15;

export type GpsZoneState = "ONLINE" | "LEAVING_RANGE" | "OFFLINE_SYNC";

export type WatchdogResolutionStatus =
  | "OPEN"
  | "VERIFIED_ARRIVED"
  | "ESCALATED_SAR";

export function buildGoogleMapsLink(latitude: number, longitude: number): string {
  return `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}

export function calculateHaversineKm(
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
