export type TripStatus =
  | "DRAFT"
  | "APPROVED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "OVERDUE"
  | "CANCELLED";

export type ChecklistCategory = "BEKAL" | "ALAT_TANGKAP" | "KESELAMATAN";

export const ACTIVE_TRIP_STATUSES: readonly TripStatus[] = [
  "APPROVED",
  "IN_PROGRESS",
  "OVERDUE",
];

export function computeTripProgressPct(
  status: TripStatus,
  plannedDepartureAt: Date,
  estimatedReturnAt: Date,
  now: Date = new Date(),
): number {
  if (status === "COMPLETED") return 100;
  if (status === "DRAFT" || status === "CANCELLED") return 0;
  if (status === "APPROVED") return 10;

  const start = plannedDepartureAt.getTime();
  const end = estimatedReturnAt.getTime();
  const current = now.getTime();

  if (end <= start) return 50;
  if (current <= start) return 15;
  if (current >= end) return status === "OVERDUE" ? 95 : 90;

  const raw = Math.round(((current - start) / (end - start)) * 100);
  return Math.max(15, Math.min(90, raw));
}

export function formatDurationLabel(start: Date, end: Date): string {
  const totalMinutes = Math.max(
    0,
    Math.round((end.getTime() - start.getTime()) / 60_000),
  );
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}j`;
  return `${hours}j ${minutes}m`;
}

export function calculateEstimatedNetProfit(params: {
  estimatedGrossRevenue: number;
  fuelLiters: number;
  fuelPricePerLiter: number;
  iceKg: number;
  icePricePerKg: number;
}): number {
  const fuelCost = params.fuelLiters * params.fuelPricePerLiter;
  const iceCost = params.iceKg * params.icePricePerKg;
  return Math.round(params.estimatedGrossRevenue - fuelCost - iceCost);
}

export function haversineDistanceKm(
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
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
