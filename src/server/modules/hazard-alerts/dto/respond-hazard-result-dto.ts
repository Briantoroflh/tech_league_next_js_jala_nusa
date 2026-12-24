import type { ExposureResponseStatus } from "../model/hazard-model";

export interface RespondHazardResultDto {
  hazardEventId: number;
  tripId: number;
  responseStatus: ExposureResponseStatus;
  respondedAt: string;
  respondedByName: string;
  gpsRecorded: boolean;
  telegramNotified: boolean;
}
