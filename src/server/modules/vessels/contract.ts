import type { CaptainOptionDto } from "./dto/captain-option-dto";
import type { PortDto } from "./dto/port-dto";
import type { SelectOptionDto } from "./dto/select-option-dto";
import type { RoleCode, RoleDto, SessionRoleDto } from "./dto/session-role-dto";
import type {
  DeleteVesselResultDto,
  VesselListResponseDto,
  VesselOwnerDto,
  VesselProfileDto,
} from "./dto/vessel-profile-dto";

export type {
  CaptainOptionDto,
  DeleteVesselResultDto,
  PortDto,
  RoleCode,
  RoleDto,
  SelectOptionDto,
  SessionRoleDto,
  VesselListResponseDto,
  VesselOwnerDto,
  VesselProfileDto,
};

export interface VesselModuleContract {
  getVesselById(vesselId: number): Promise<VesselProfileDto | null>;
  getPrimaryVesselByUserId(userId: number): Promise<VesselProfileDto | null>;
}
