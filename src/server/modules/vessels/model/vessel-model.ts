import type { RoleCode } from "../dto/session-role-dto";
import type { VesselProfileDto } from "../dto/vessel-profile-dto";
import { toPortDto, type PortRecord } from "./port-model";

export interface VesselRecord {
  vesselId: number;
  ownerId: number;
  vesselName: string;
  captainName: string;
  engineHp: number;
  boxCapacityKg: string;
  fuelConsumptionLPerKm: string;
  updatedAt: Date;
  homePort: PortRecord;
}

export interface AppUserRecord {
  userId: number;
  fullName: string;
  email: string | null;
  isDemoAccount: boolean;
  roleId: number | null;
  roleCode: string | null;
  roleName: string | null;
}

export interface VesselErrorDetail {
  field?: string;
  message: string;
}

export class VesselModuleError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: VesselErrorDetail[],
  ) {
    super(message);
    this.name = "VesselModuleError";
  }
}

export function normalizeRoleCode(roleCode: string | null): RoleCode {
  if (roleCode === "PETUGAS_DERMAGA") {
    return "PETUGAS_DERMAGA";
  }
  return "NELAYAN";
}

export function toVesselProfileDto(record: VesselRecord): VesselProfileDto {
  return {
    vesselId: record.vesselId,
    ownerId: record.ownerId,
    vesselName: record.vesselName,
    captainName: record.captainName,
    engineHp: record.engineHp,
    boxCapacityKg: Number(record.boxCapacityKg),
    fuelConsumptionLPerKm: Number(record.fuelConsumptionLPerKm),
    homePort: toPortDto(record.homePort),
    updatedAt: record.updatedAt.toISOString(),
  };
}
