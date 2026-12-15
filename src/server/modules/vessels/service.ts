import "server-only";

import type { VesselModuleContract } from "./contract";
import type { PortDto } from "./dto/port-dto";
import type { RoleCode, SessionRoleDto } from "./dto/session-role-dto";
import type {
  DeleteVesselResultDto,
  VesselListResponseDto,
  VesselProfileDto,
} from "./dto/vessel-profile-dto";
import { toPortDto } from "./model/port-model";
import {
  normalizeRoleCode,
  toVesselProfileDto,
  VesselModuleError,
  type AppUserRecord,
} from "./model/vessel-model";
import type { VesselRepository } from "./repository";
import type { CreateVesselInput } from "./validation/create-vessel-validation";
import type { SwitchRoleInput } from "./validation/switch-role-validation";
import type { UpdateVesselInput } from "./validation/update-vessel-validation";
import type { ListVesselsQuery } from "./validation/vessel-query-validation";

export class VesselService implements VesselModuleContract {
  constructor(private readonly vesselRepo: VesselRepository) {}

  async getVesselById(vesselId: number): Promise<VesselProfileDto | null> {
    const vessel = await this.vesselRepo.findVesselById(vesselId);
    return vessel ? toVesselProfileDto(vessel) : null;
  }

  async getPrimaryVesselByUserId(
    userId: number,
  ): Promise<VesselProfileDto | null> {
    const vessel = await this.vesselRepo.findPrimaryVesselByUserId(userId);
    return vessel ? toVesselProfileDto(vessel) : null;
  }

  async listPorts(search?: string): Promise<PortDto[]> {
    const portRecords = await this.vesselRepo.listPorts(search);
    return portRecords.map(toPortDto);
  }

  async listVesselsForUser(
    userEmail: string,
    query: ListVesselsQuery,
  ): Promise<VesselListResponseDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const activeRole = normalizeRoleCode(currentUser.roleCode);

    const vessels = await this.vesselRepo.listVessels({
      ownerId: activeRole === "NELAYAN" ? currentUser.userId : undefined,
      homePortId: query.homePortId,
      search: query.search,
    });

    const data = vessels.map(toVesselProfileDto);

    return {
      data,
      meta: {
        total: data.length,
        activeRole,
      },
    };
  }

  async createVesselForUser(
    userEmail: string,
    input: CreateVesselInput,
  ): Promise<VesselProfileDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    await this.assertPortExists(input.homePortId);

    const created = await this.vesselRepo.createVessel({
      ownerId: currentUser.userId,
      homePortId: input.homePortId,
      vesselName: input.vesselName,
      engineHp: input.engineHp,
      boxCapacityKg: input.boxCapacityKg.toFixed(2),
      fuelConsumptionLPerKm: input.fuelConsumptionLPerKm.toFixed(2),
      captainName: input.captainName,
    });

    return toVesselProfileDto(created);
  }

  async getVesselDetailForUser(
    userEmail: string,
    vesselId: number,
  ): Promise<VesselProfileDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const vessel = await this.vesselRepo.findVesselById(vesselId);

    if (!vessel) {
      throw new VesselModuleError(
        404,
        "VESSEL_NOT_FOUND",
        "Profil kapal tidak ditemukan",
      );
    }

    this.assertCanAccessVessel(currentUser, vessel.ownerId);

    return toVesselProfileDto(vessel);
  }

  async updateVesselForUser(
    userEmail: string,
    vesselId: number,
    input: UpdateVesselInput,
  ): Promise<VesselProfileDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const existing = await this.vesselRepo.findVesselById(vesselId);

    if (!existing) {
      throw new VesselModuleError(
        404,
        "VESSEL_NOT_FOUND",
        "Profil kapal tidak ditemukan",
      );
    }

    this.assertCanAccessVessel(currentUser, existing.ownerId);
    await this.assertPortExists(input.homePortId);

    const updated = await this.vesselRepo.updateVessel(
      vesselId,
      existing.ownerId,
      {
        homePortId: input.homePortId,
        vesselName: input.vesselName,
        engineHp: input.engineHp,
        boxCapacityKg: input.boxCapacityKg.toFixed(2),
        fuelConsumptionLPerKm: input.fuelConsumptionLPerKm.toFixed(2),
        captainName: input.captainName,
      },
    );

    return toVesselProfileDto(updated);
  }

  async deleteVesselForUser(
    userEmail: string,
    vesselId: number,
  ): Promise<DeleteVesselResultDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const existing = await this.vesselRepo.findVesselById(vesselId);

    if (!existing) {
      throw new VesselModuleError(
        404,
        "VESSEL_NOT_FOUND",
        "Profil kapal tidak ditemukan",
      );
    }

    this.assertCanAccessVessel(currentUser, existing.ownerId);
    await this.vesselRepo.deleteVessel(vesselId);

    return {
      vesselId,
      deleted: true,
    };
  }

  async switchRoleForUser(
    userEmail: string,
    input: SwitchRoleInput,
  ): Promise<SessionRoleDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const targetRole = await this.vesselRepo.findRoleByCode(input.roleCode);

    if (!targetRole) {
      throw new VesselModuleError(
        404,
        "ROLE_NOT_FOUND",
        `Role ${input.roleCode} tidak ditemukan di master roles`,
      );
    }

    await this.vesselRepo.updateUserRole(currentUser.userId, targetRole.roleId);

    return {
      userId: currentUser.userId,
      fullName: currentUser.fullName,
      email: currentUser.email,
      isDemoAccount: currentUser.isDemoAccount,
      role: {
        roleId: targetRole.roleId,
        roleCode: targetRole.roleCode as RoleCode,
        roleName: targetRole.roleName,
      },
    };
  }

  private async resolveCurrentUser(email: string): Promise<AppUserRecord> {
    const user = await this.vesselRepo.findUserByEmail(email);

    if (!user) {
      throw new VesselModuleError(
        404,
        "USER_PROFILE_NOT_FOUND",
        "Profil pengguna aplikasi tidak ditemukan untuk akun ini",
      );
    }

    return user;
  }

  private async assertPortExists(homePortId: number): Promise<void> {
    const port = await this.vesselRepo.findPortById(homePortId);

    if (!port) {
      throw new VesselModuleError(
        404,
        "PORT_NOT_FOUND",
        `Dermaga dengan ID ${homePortId} tidak ditemukan`,
      );
    }
  }

  private assertCanAccessVessel(
    currentUser: AppUserRecord,
    vesselOwnerId: number,
  ): void {
    const activeRole = normalizeRoleCode(currentUser.roleCode);

    if (
      activeRole !== "PETUGAS_DERMAGA" &&
      vesselOwnerId !== currentUser.userId
    ) {
      throw new VesselModuleError(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki izin untuk mengakses profil kapal ini",
      );
    }
  }
}
