import "server-only";

import { and, asc, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import type { Database } from "@/server/db";
import { ports, roles, users, vessels } from "@/server/db/schema";
import type { RoleCode } from "./dto/session-role-dto";
import type { PortRecord } from "./model/port-model";
import {
  VesselModuleError,
  type AppUserRecord,
  type VesselRecord,
} from "./model/vessel-model";

export interface ListVesselsFilter {
  ownerId?: number;
  homePortId?: number;
  search?: string;
}

export interface CreateVesselRecordInput {
  ownerId: number;
  homePortId: number;
  vesselName: string;
  engineHp: number;
  boxCapacityKg: string;
  fuelConsumptionLPerKm: string;
  captainName?: string;
}

export interface UpdateVesselRecordInput {
  homePortId: number;
  vesselName: string;
  engineHp: number;
  boxCapacityKg: string;
  fuelConsumptionLPerKm: string;
  captainName?: string;
  phoneNumber?: string | null;
  address?: string | null;
  gender?: string | null;
  age?: number | null;
  nik?: string | null;
}

function getPgErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") {
    return undefined;
  }

  if ("code" in error && typeof error.code === "string") {
    return error.code;
  }

  if ("cause" in error && error.cause && typeof error.cause === "object") {
    const cause = error.cause as { code?: unknown };
    if (typeof cause.code === "string") {
      return cause.code;
    }
  }

  return undefined;
}

function escapeIlikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export class VesselRepository {
  constructor(private readonly db: Database) {}

  async findUserByEmail(email: string): Promise<AppUserRecord | null> {
    const [row] = await this.db
      .select({
        userId: users.userId,
        fullName: users.fullName,
        email: users.email,
        isDemoAccount: users.isDemoAccount,
        roleId: users.roleId,
        roleCode: roles.roleCode,
        roleName: roles.roleName,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(eq(users.email, email))
      .limit(1);

    return row ?? null;
  }

  async findUserById(userId: number): Promise<AppUserRecord | null> {
    const [row] = await this.db
      .select({
        userId: users.userId,
        fullName: users.fullName,
        email: users.email,
        isDemoAccount: users.isDemoAccount,
        roleId: users.roleId,
        roleCode: roles.roleCode,
        roleName: roles.roleName,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(eq(users.userId, userId))
      .limit(1);

    return row ?? null;
  }

  async listNelayanUsers(search?: string): Promise<
    {
      userId: number;
      fullName: string;
      email: string | null;
    }[]
  > {
    const nelayanRoleCondition = or(
      eq(roles.roleCode, "NELAYAN"),
      ilike(roles.roleName, "%nelayan%"),
    );
    const conditions: SQL[] = nelayanRoleCondition ? [nelayanRoleCondition] : [];
    if (search) {
      const pattern = `%${escapeIlikePattern(search)}%`;
      const searchCondition = or(
        ilike(users.fullName, pattern),
        ilike(users.email, pattern),
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    return this.db
      .select({
        userId: users.userId,
        fullName: users.fullName,
        email: users.email,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.roleId))
      .where(and(...conditions))
      .orderBy(asc(users.fullName));
  }

  async findRoleByCode(roleCode: RoleCode): Promise<{
    roleId: number;
    roleCode: string;
    roleName: string;
  } | null> {
    const [row] = await this.db
      .select({
        roleId: roles.roleId,
        roleCode: roles.roleCode,
        roleName: roles.roleName,
      })
      .from(roles)
      .where(eq(roles.roleCode, roleCode))
      .limit(1);

    return row ?? null;
  }

  async updateUserRole(userId: number, roleId: number): Promise<void> {
    await this.db
      .update(users)
      .set({ roleId })
      .where(eq(users.userId, userId));
  }

  async listPorts(search?: string): Promise<PortRecord[]> {
    const whereClause = search
      ? ilike(ports.portName, `%${escapeIlikePattern(search)}%`)
      : undefined;

    return this.db
      .select({
        portId: ports.portId,
        portName: ports.portName,
        latitude: ports.latitude,
        longitude: ports.longitude,
      })
      .from(ports)
      .where(whereClause)
      .orderBy(asc(ports.portName));
  }

  async findPortById(portId: number): Promise<PortRecord | null> {
    const [row] = await this.db
      .select({
        portId: ports.portId,
        portName: ports.portName,
        latitude: ports.latitude,
        longitude: ports.longitude,
      })
      .from(ports)
      .where(eq(ports.portId, portId))
      .limit(1);

    return row ?? null;
  }

  async findVesselById(vesselId: number): Promise<VesselRecord | null> {
    const [row] = await this.db
      .select({
        vesselId: vessels.vesselId,
        ownerId: vessels.ownerId,
        vesselName: vessels.vesselName,
        captainName: users.fullName,
        owner: {
          userId: users.userId,
          fullName: users.fullName,
          roleCode: roles.roleCode,
          roleName: roles.roleName,
          phoneNumber: users.phoneNumber,
          email: users.email,
          address: users.address,
          gender: users.gender,
          age: users.age,
          nik: users.nik,
        },
        engineHp: vessels.engineHp,
        boxCapacityKg: vessels.boxCapacityKg,
        fuelConsumptionLPerKm: vessels.fuelConsumptionLPerKm,
        updatedAt: vessels.updatedAt,
        homePort: {
          portId: ports.portId,
          portName: ports.portName,
          latitude: ports.latitude,
          longitude: ports.longitude,
        },
      })
      .from(vessels)
      .innerJoin(ports, eq(vessels.homePortId, ports.portId))
      .innerJoin(users, eq(vessels.ownerId, users.userId))
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(eq(vessels.vesselId, vesselId))
      .limit(1);

    return row ?? null;
  }

  async findPrimaryVesselByUserId(userId: number): Promise<VesselRecord | null> {
    const [row] = await this.db
      .select({
        vesselId: vessels.vesselId,
        ownerId: vessels.ownerId,
        vesselName: vessels.vesselName,
        captainName: users.fullName,
        owner: {
          userId: users.userId,
          fullName: users.fullName,
          roleCode: roles.roleCode,
          roleName: roles.roleName,
          phoneNumber: users.phoneNumber,
          email: users.email,
          address: users.address,
          gender: users.gender,
          age: users.age,
          nik: users.nik,
        },
        engineHp: vessels.engineHp,
        boxCapacityKg: vessels.boxCapacityKg,
        fuelConsumptionLPerKm: vessels.fuelConsumptionLPerKm,
        updatedAt: vessels.updatedAt,
        homePort: {
          portId: ports.portId,
          portName: ports.portName,
          latitude: ports.latitude,
          longitude: ports.longitude,
        },
      })
      .from(vessels)
      .innerJoin(ports, eq(vessels.homePortId, ports.portId))
      .innerJoin(users, eq(vessels.ownerId, users.userId))
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(eq(vessels.ownerId, userId))
      .orderBy(desc(vessels.updatedAt), asc(vessels.vesselId))
      .limit(1);

    return row ?? null;
  }

  async listVessels(filters: ListVesselsFilter): Promise<VesselRecord[]> {
    const conditions: SQL[] = [];

    if (filters.ownerId !== undefined) {
      conditions.push(eq(vessels.ownerId, filters.ownerId));
    }

    if (filters.homePortId !== undefined) {
      conditions.push(eq(vessels.homePortId, filters.homePortId));
    }

    if (filters.search) {
      const pattern = `%${escapeIlikePattern(filters.search)}%`;
      const searchCondition = or(
        ilike(vessels.vesselName, pattern),
        ilike(users.fullName, pattern),
      );
      if (searchCondition) {
        conditions.push(searchCondition);
      }
    }

    return this.db
      .select({
        vesselId: vessels.vesselId,
        ownerId: vessels.ownerId,
        vesselName: vessels.vesselName,
        captainName: users.fullName,
        owner: {
          userId: users.userId,
          fullName: users.fullName,
          roleCode: roles.roleCode,
          roleName: roles.roleName,
          phoneNumber: users.phoneNumber,
          email: users.email,
          address: users.address,
          gender: users.gender,
          age: users.age,
          nik: users.nik,
        },
        engineHp: vessels.engineHp,
        boxCapacityKg: vessels.boxCapacityKg,
        fuelConsumptionLPerKm: vessels.fuelConsumptionLPerKm,
        updatedAt: vessels.updatedAt,
        homePort: {
          portId: ports.portId,
          portName: ports.portName,
          latitude: ports.latitude,
          longitude: ports.longitude,
        },
      })
      .from(vessels)
      .innerJoin(ports, eq(vessels.homePortId, ports.portId))
      .innerJoin(users, eq(vessels.ownerId, users.userId))
      .leftJoin(roles, eq(users.roleId, roles.roleId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(vessels.updatedAt), desc(vessels.vesselId));
  }

  async createVessel(input: CreateVesselRecordInput): Promise<VesselRecord> {
    const vesselId = await this.db.transaction(async (tx) => {
      if (input.captainName) {
        await tx
          .update(users)
          .set({ fullName: input.captainName })
          .where(eq(users.userId, input.ownerId));
      }

      const [inserted] = await tx
        .insert(vessels)
        .values({
          ownerId: input.ownerId,
          homePortId: input.homePortId,
          vesselName: input.vesselName,
          engineHp: input.engineHp,
          boxCapacityKg: input.boxCapacityKg,
          fuelConsumptionLPerKm: input.fuelConsumptionLPerKm,
          updatedAt: new Date(),
        })
        .returning({ vesselId: vessels.vesselId });

      return inserted.vesselId;
    });

    const created = await this.findVesselById(vesselId);
    if (!created) {
      throw new VesselModuleError(
        500,
        "VESSEL_CREATE_FAILED",
        "Gagal memuat profil kapal setelah disimpan",
      );
    }

    return created;
  }

  async updateVessel(
    vesselId: number,
    ownerId: number,
    input: UpdateVesselRecordInput,
  ): Promise<VesselRecord> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(vessels)
        .set({
          homePortId: input.homePortId,
          vesselName: input.vesselName,
          engineHp: input.engineHp,
          boxCapacityKg: input.boxCapacityKg,
          fuelConsumptionLPerKm: input.fuelConsumptionLPerKm,
          updatedAt: new Date(),
        })
        .where(eq(vessels.vesselId, vesselId));

      const userPatch: {
        fullName?: string;
        phoneNumber?: string | null;
        address?: string | null;
        gender?: string | null;
        age?: number | null;
        nik?: string | null;
      } = {};
      if (input.captainName !== undefined) userPatch.fullName = input.captainName;
      if (input.phoneNumber !== undefined) userPatch.phoneNumber = input.phoneNumber;
      if (input.address !== undefined) userPatch.address = input.address;
      if (input.gender !== undefined) userPatch.gender = input.gender;
      if (input.age !== undefined) userPatch.age = input.age;
      if (input.nik !== undefined) userPatch.nik = input.nik;

      if (Object.keys(userPatch).length > 0) {
        await tx
          .update(users)
          .set(userPatch)
          .where(eq(users.userId, ownerId));
      }
    });

    const updated = await this.findVesselById(vesselId);
    if (!updated) {
      throw new VesselModuleError(
        404,
        "VESSEL_NOT_FOUND",
        "Profil kapal tidak ditemukan",
      );
    }

    return updated;
  }

  async deleteVessel(vesselId: number): Promise<void> {
    try {
      await this.db.delete(vessels).where(eq(vessels.vesselId, vesselId));
    } catch (error) {
      if (getPgErrorCode(error) === "23503") {
        throw new VesselModuleError(
          409,
          "VESSEL_IN_USE",
          "Profil kapal tidak dapat dihapus karena masih digunakan pada data pelayaran",
        );
      }
      throw error;
    }
  }
}
