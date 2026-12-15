import type { PortDto } from "./port-dto";
import type { RoleCode } from "./session-role-dto";

export interface VesselProfileDto {
  vesselId: number;
  ownerId: number;
  vesselName: string;
  captainName: string;
  engineHp: number;
  boxCapacityKg: number;
  fuelConsumptionLPerKm: number;
  homePort: PortDto;
  updatedAt: string;
}

export interface VesselListResponseDto {
  data: VesselProfileDto[];
  meta: {
    total: number;
    activeRole: RoleCode;
  };
}

export interface DeleteVesselResultDto {
  vesselId: number;
  deleted: true;
}
