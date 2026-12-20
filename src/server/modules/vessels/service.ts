import "server-only";

import type { VesselModuleContract } from "./contract";
import type { CaptainOptionDto } from "./dto/captain-option-dto";
import type { PortDto } from "./dto/port-dto";
import type { SelectOptionDto } from "./dto/select-option-dto";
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

  async listPortOptions(search?: string): Promise<SelectOptionDto<number>[]> {
    const portRecords = await this.vesselRepo.listPorts(search);
    return portRecords.map((port) => ({
      value: port.portId,
      label: port.portName,
    }));
  }

  async listCaptainOptionsForUser(
    userEmail: string,
    search?: string,
  ): Promise<SelectOptionDto<number>[]> {
    const captains = await this.listNelayanCaptainsForUser(userEmail, search);
    return captains.map((captain) => ({
      value: captain.userId,
      label: captain.email
        ? `${captain.fullName} — ${captain.email}`
        : captain.fullName,
    }));
  }

  async listNelayanCaptainsForUser(
    userEmail: string,
    search?: string,
  ): Promise<CaptainOptionDto[]> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const activeRole = normalizeRoleCode(currentUser.roleCode);

    if (activeRole !== "PETUGAS_DERMAGA") {
      throw new VesselModuleError(
        403,
        "FORBIDDEN",
        "Hanya Petugas Dermaga yang dapat melihat daftar nakhoda",
      );
    }

    return this.vesselRepo.listNelayanUsers(search);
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
        currentUserFullName: currentUser.fullName,
      },
    };
  }

  async createVesselForUser(
    userEmail: string,
    input: CreateVesselInput,
  ): Promise<VesselProfileDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const activeRole = normalizeRoleCode(currentUser.roleCode);

    if (activeRole !== "PETUGAS_DERMAGA") {
      throw new VesselModuleError(
        403,
        "FORBIDDEN",
        "Hanya Petugas Dermaga yang dapat menambahkan profil kapal baru",
      );
    }

    const ownerUser = await this.vesselRepo.findUserById(input.ownerId);
    if (!ownerUser) {
      throw new VesselModuleError(
        404,
        "OWNER_NOT_FOUND",
        `Nakhoda dengan ID ${input.ownerId} tidak ditemukan`,
        [{ field: "ownerId", message: "Nakhoda tidak ditemukan" }],
      );
    }

    const isNelayanOwner =
      ownerUser.roleCode === "NELAYAN" ||
      (ownerUser.roleName?.toLowerCase().includes("nelayan") ?? false);

    if (!isNelayanOwner) {
      throw new VesselModuleError(
        400,
        "INVALID_OWNER_ROLE",
        "Pemilik kapal harus memiliki role NELAYAN",
        [{ field: "ownerId", message: "Pilih user dengan role NELAYAN" }],
      );
    }

    await this.assertPortExists(input.homePortId);

    const created = await this.vesselRepo.createVessel({
      ownerId: ownerUser.userId,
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
        phoneNumber: input.phoneNumber,
        address: input.address,
        gender: input.gender,
        age: input.age,
        nik: input.nik,
      },
    );

    return toVesselProfileDto(updated);
  }

  async deleteVesselForUser(
    userEmail: string,
    vesselId: number,
  ): Promise<DeleteVesselResultDto> {
    const currentUser = await this.resolveCurrentUser(userEmail);
    const activeRole = normalizeRoleCode(currentUser.roleCode);

    if (activeRole !== "PETUGAS_DERMAGA") {
      throw new VesselModuleError(
        403,
        "FORBIDDEN",
        "Hanya Petugas Dermaga yang dapat menghapus profil kapal",
      );
    }

    const existing = await this.vesselRepo.findVesselById(vesselId);

    if (!existing) {
      throw new VesselModuleError(
        404,
        "VESSEL_NOT_FOUND",
        "Profil kapal tidak ditemukan",
      );
    }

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
