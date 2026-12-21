export type SafetyStatus = "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA";

export interface ZoneWeatherDto {
  zoneId: number;
  zoneCode: string;
  zoneName: string;
  centerLat: number;
  centerLng: number;
  waveHeightM: number;
  windSpeedKnots: number;
  precipitationMm: number;
  safetyStatus: SafetyStatus;
  isSimulated: boolean;
  weatherId: number | null;
  recordedAt: string;
}
