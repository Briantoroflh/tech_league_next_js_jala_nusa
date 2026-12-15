import type { PortDto } from "../dto/port-dto";

export interface PortRecord {
  portId: number;
  portName: string;
  latitude: string;
  longitude: string;
}

export function toPortDto(record: PortRecord): PortDto {
  return {
    portId: record.portId,
    portName: record.portName,
    latitude: Number(record.latitude),
    longitude: Number(record.longitude),
  };
}
