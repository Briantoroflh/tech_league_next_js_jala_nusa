const EARTH_RADIUS_KM = 6_371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Hitung jarak lingkaran besar (great-circle) antara dua koordinat GPS dalam kilometer.
 */
export function calculateHaversineDistanceKm(
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number,
): number {
  const deltaLat = toRadians(toLat - fromLat);
  const deltaLng = toRadians(toLng - fromLng);
  const originLatRad = toRadians(fromLat);
  const destLatRad = toRadians(toLat);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(originLatRad) *
      Math.cos(destLatRad) *
      Math.sin(deltaLng / 2) *
      Math.sin(deltaLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceKm = EARTH_RADIUS_KM * c;

  return Number(distanceKm.toFixed(1));
}

/**
 * Hitung estimasi jam pulang (HH:MM) dari jam berangkat dan durasi melaut.
 */
export function computeReturnEta(
  departureTime: string,
  durationHours: number,
): string {
  const [hourStr, minuteStr] = departureTime.split(":");
  const startHours = Number(hourStr);
  const startMinutes = Number(minuteStr);

  if (!Number.isFinite(startHours) || !Number.isFinite(startMinutes)) {
    return departureTime;
  }

  const startTotalMinutes = startHours * 60 + startMinutes;
  const durationMinutes = Math.round(durationHours * 60);
  const endTotalMinutes =
    (((startTotalMinutes + durationMinutes) % (24 * 60)) + 24 * 60) % (24 * 60);

  const endHour = String(Math.floor(endTotalMinutes / 60)).padStart(2, "0");
  const endMinute = String(endTotalMinutes % 60).padStart(2, "0");

  return `${endHour}:${endMinute}`;
}
