import type { PortDto } from "./port-dto";
import type { RoleCode } from "./session-role-dto";

export interface VesselOwnerDto {
  userId: number;
  fullName: string;
  roleCode: RoleCode;
  roleName: string;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  gender: string | null;
  age: number | null;
  nik: string | null;
}

export interface VesselProfileDto {
  vesselId: number;
  ownerId: number;
  vesselName: string;
  captainName: string;
  owner: VesselOwnerDto;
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
    currentUserFullName: string;
  };
}

export interface DeleteVesselResultDto {
  vesselId: number;
  deleted: true;
}
