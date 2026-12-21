export type IntegrationHealthState = "online" | "degraded" | "offline";

export interface IntegrationStatusDto {
  id: "meteo" | "telegram" | "tpi";
  label: string;
  state: IntegrationHealthState;
  detail: string;
  latencyMs: number | null;
}

export interface SystemStatusResponseDto {
  checkedAt: string;
  overallState: IntegrationHealthState;
  meteoWaveHeightM: number | null;
  meteoZoneName: string | null;
  meteoIsFallback: boolean;
  integrations: IntegrationStatusDto[];
}
