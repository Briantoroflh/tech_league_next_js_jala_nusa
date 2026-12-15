import type { PortDto } from "./dto/port-dto";
import type { RoleCode, RoleDto, SessionRoleDto } from "./dto/session-role-dto";
import type {
  DeleteVesselResultDto,
  VesselListResponseDto,
  VesselProfileDto,
} from "./dto/vessel-profile-dto";

export type {
  DeleteVesselResultDto,
  PortDto,
  RoleCode,
  RoleDto,
  SessionRoleDto,
  VesselListResponseDto,
  VesselProfileDto,
};

export interface VesselModuleContract {
  getVesselById(vesselId: number): Promise<VesselProfileDto | null>;
  getPrimaryVesselByUserId(userId: number): Promise<VesselProfileDto | null>;
}
