import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import { mapKkpDatasetRecords } from "../modules/market-sync/model/kkp-dataset-mapper";

export const DEMO_ACCOUNT_CONFIG = {
  authUserId: "demo-user-pak-budi",
  authAccountId: "demo-account-pak-budi",
  email: "demo.nelayan@jalanusa.id",
  password: process.env.DEMO_ACCOUNT_PASSWORD ?? "DemoJalanusa2026!",
  fullName: "Pak Budi",
  phoneNumber: "081234567890",
  vessel: {
    vesselName: "KM Bahari 02",
    homePortName: "Dermaga Pelabuhanratu",
    engineHp: 24,
    boxCapacityKg: "150.00",
    fuelConsumptionLPerKm: "0.45",
  },
} as const;

export const DEMO_PETUGAS_CONFIG = {
  authUserId: "demo-user-petugas-dermaga",
  authAccountId: "demo-account-petugas-dermaga",
  email: "petugas.dermaga@jalanusa.id",
  password: process.env.DEMO_ACCOUNT_PASSWORD ?? "DemoJalanusa2026!",
  fullName: "Petugas Dermaga",
  phoneNumber: "081234567891",
} as const;

const SEED_ROLES = [
  {
    roleCode: "NELAYAN",
    roleName: "Nelayan",
    description:
      "Nakhoda atau pemilik kapal nelayan yang mengelola profil kapal dan rencana melaut pribadinya.",
  },
  {
    roleCode: "PETUGAS_DERMAGA",
    roleName: "Petugas Dermaga",
    description:
      "Petugas dermaga yang memantau seluruh kapal serta membantu pengelolaan profil kapal di dermaga.",
  },
] as const;

const SEED_PORTS = [
  {
    portName: "Dermaga Pelabuhanratu",
    latitude: "-6.989600",
    longitude: "106.541300",
  },
  {
    portName: "Dermaga Muara Baru",
    latitude: "-6.101400",
    longitude: "106.801900",
  },
  {
    portName: "Dermaga Cilacap",
    latitude: "-7.737500",
    longitude: "109.005800",
  },
  {
    portName: "Dermaga Tegal",
    latitude: "-6.854700",
    longitude: "109.138100",
  },
  {
    portName: "Dermaga Benoa",
    latitude: "-8.742800",
    longitude: "115.211600",
  },
] as const;

const SEED_FISHING_ZONES = [
  {
    zoneCode: "ZONA_A",
    zoneName: "Pesisir Selatan",
    centerLat: "-7.022000",
    centerLng: "106.475000",
  },
  {
    zoneCode: "ZONA_B",
    zoneName: "Perairan Teluk Timur",
    centerLat: "-7.105000",
    centerLng: "106.352000",
  },
  {
    zoneCode: "ZONA_C",
    zoneName: "Lepas Karang Barat",
    centerLat: "-7.212000",
    centerLng: "106.205000",
  },
] as const;

async function seed() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      "DATABASE_URL atau DATABASE_URL_UNPOOLED belum diset di environment.",
    );
  }

  const pool = new Pool({ connectionString });
  const db = drizzle(pool, { schema });

  try {
    console.log("Seeding master roles...");
    const roleMap = new Map<string, number>();

    for (const role of SEED_ROLES) {
      const [upsertedRole] = await db
        .insert(schema.roles)
        .values({
          roleCode: role.roleCode,
          roleName: role.roleName,
          description: role.description,
        })
        .onConflictDoUpdate({
          target: schema.roles.roleCode,
          set: {
            roleName: role.roleName,
            description: role.description,
          },
        })
        .returning({
          roleId: schema.roles.roleId,
          roleCode: schema.roles.roleCode,
        });

      roleMap.set(upsertedRole.roleCode, upsertedRole.roleId);
    }

    console.log("Seeding master ports...");
    const portMap = new Map<string, number>();

    for (const port of SEED_PORTS) {
      const [upsertedPort] = await db
        .insert(schema.ports)
        .values({
          portName: port.portName,
          latitude: port.latitude,
          longitude: port.longitude,
        })
        .onConflictDoUpdate({
          target: schema.ports.portName,
          set: {
            latitude: port.latitude,
            longitude: port.longitude,
          },
        })
        .returning({
          portId: schema.ports.portId,
          portName: schema.ports.portName,
        });

      portMap.set(upsertedPort.portName, upsertedPort.portId);
    }

    const nelayanRoleId = roleMap.get("NELAYAN");
    const petugasRoleId = roleMap.get("PETUGAS_DERMAGA");
    const pelabuhanratuPortId = portMap.get(
      DEMO_ACCOUNT_CONFIG.vessel.homePortName,
    );

    if (!nelayanRoleId || !petugasRoleId || !pelabuhanratuPortId) {
      throw new Error(
        "Master role NELAYAN/PETUGAS_DERMAGA atau Dermaga Pelabuhanratu gagal dibuat.",
      );
    }

    console.log("Seeding demo auth_user & auth_account...");
    const hashedPassword = await hashPassword(DEMO_ACCOUNT_CONFIG.password);
    const now = new Date();

    const [existingAuthUser] = await db
      .select({ id: schema.authUser.id })
      .from(schema.authUser)
      .where(eq(schema.authUser.email, DEMO_ACCOUNT_CONFIG.email))
      .limit(1);

    const authUserId = existingAuthUser?.id ?? DEMO_ACCOUNT_CONFIG.authUserId;

    if (existingAuthUser) {
      await db
        .update(schema.authUser)
        .set({
          name: DEMO_ACCOUNT_CONFIG.fullName,
          phoneNumber: DEMO_ACCOUNT_CONFIG.phoneNumber,
          emailVerified: true,
          updatedAt: now,
        })
        .where(eq(schema.authUser.id, authUserId));
    } else {
      await db.insert(schema.authUser).values({
        id: authUserId,
        name: DEMO_ACCOUNT_CONFIG.fullName,
        email: DEMO_ACCOUNT_CONFIG.email,
        phoneNumber: DEMO_ACCOUNT_CONFIG.phoneNumber,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    const [existingAccount] = await db
      .select({ id: schema.authAccount.id })
      .from(schema.authAccount)
      .where(
        and(
          eq(schema.authAccount.userId, authUserId),
          eq(schema.authAccount.providerId, "credential"),
        ),
      )
      .limit(1);

    if (existingAccount) {
      await db
        .update(schema.authAccount)
        .set({
          accountId: authUserId,
          password: hashedPassword,
          updatedAt: now,
        })
        .where(eq(schema.authAccount.id, existingAccount.id));
    } else {
      await db.insert(schema.authAccount).values({
        id: DEMO_ACCOUNT_CONFIG.authAccountId,
        accountId: authUserId,
        providerId: "credential",
        userId: authUserId,
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      });
    }

    console.log("Seeding demo application user...");
    const [demoUser] = await db
      .insert(schema.users)
      .values({
        roleId: nelayanRoleId,
        fullName: DEMO_ACCOUNT_CONFIG.fullName,
        email: DEMO_ACCOUNT_CONFIG.email,
        phoneNumber: DEMO_ACCOUNT_CONFIG.phoneNumber,
        isDemoAccount: true,
      })
      .onConflictDoUpdate({
        target: schema.users.email,
        set: {
          roleId: nelayanRoleId,
          fullName: DEMO_ACCOUNT_CONFIG.fullName,
          phoneNumber: DEMO_ACCOUNT_CONFIG.phoneNumber,
          isDemoAccount: true,
        },
      })
      .returning({
        userId: schema.users.userId,
        email: schema.users.email,
      });

    console.log("Seeding demo vessel (KM Bahari 02)...");
    const [existingVessel] = await db
      .select({ vesselId: schema.vessels.vesselId })
      .from(schema.vessels)
      .where(
        and(
          eq(schema.vessels.ownerId, demoUser.userId),
          eq(schema.vessels.vesselName, DEMO_ACCOUNT_CONFIG.vessel.vesselName),
        ),
      )
      .limit(1);

    if (existingVessel) {
      await db
        .update(schema.vessels)
        .set({
          homePortId: pelabuhanratuPortId,
          engineHp: DEMO_ACCOUNT_CONFIG.vessel.engineHp,
          boxCapacityKg: DEMO_ACCOUNT_CONFIG.vessel.boxCapacityKg,
          fuelConsumptionLPerKm:
            DEMO_ACCOUNT_CONFIG.vessel.fuelConsumptionLPerKm,
          updatedAt: now,
        })
        .where(eq(schema.vessels.vesselId, existingVessel.vesselId));
    } else {
      await db.insert(schema.vessels).values({
        ownerId: demoUser.userId,
        homePortId: pelabuhanratuPortId,
        vesselName: DEMO_ACCOUNT_CONFIG.vessel.vesselName,
        engineHp: DEMO_ACCOUNT_CONFIG.vessel.engineHp,
        boxCapacityKg: DEMO_ACCOUNT_CONFIG.vessel.boxCapacityKg,
        fuelConsumptionLPerKm: DEMO_ACCOUNT_CONFIG.vessel.fuelConsumptionLPerKm,
        updatedAt: now,
      });
    }

    console.log("Seeding demo Petugas Dermaga account...");
    const [existingPetugasAuth] = await db
      .select({ id: schema.authUser.id })
      .from(schema.authUser)
      .where(eq(schema.authUser.email, DEMO_PETUGAS_CONFIG.email))
      .limit(1);

    const petugasAuthUserId =
      existingPetugasAuth?.id ?? DEMO_PETUGAS_CONFIG.authUserId;

    if (existingPetugasAuth) {
      await db
        .update(schema.authUser)
        .set({
          name: DEMO_PETUGAS_CONFIG.fullName,
          phoneNumber: DEMO_PETUGAS_CONFIG.phoneNumber,
          emailVerified: true,
          updatedAt: now,
        })
        .where(eq(schema.authUser.id, petugasAuthUserId));
    } else {
      await db.insert(schema.authUser).values({
        id: petugasAuthUserId,
        name: DEMO_PETUGAS_CONFIG.fullName,
        email: DEMO_PETUGAS_CONFIG.email,
        phoneNumber: DEMO_PETUGAS_CONFIG.phoneNumber,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    }

    const [existingPetugasAccount] = await db
      .select({ id: schema.authAccount.id })
      .from(schema.authAccount)
      .where(
        and(
          eq(schema.authAccount.userId, petugasAuthUserId),
          eq(schema.authAccount.providerId, "credential"),
        ),
      )
      .limit(1);

    if (existingPetugasAccount) {
      await db
        .update(schema.authAccount)
        .set({
          accountId: petugasAuthUserId,
          password: hashedPassword,
          updatedAt: now,
        })
        .where(eq(schema.authAccount.id, existingPetugasAccount.id));
    } else {
      await db.insert(schema.authAccount).values({
        id: DEMO_PETUGAS_CONFIG.authAccountId,
        accountId: petugasAuthUserId,
        providerId: "credential",
        userId: petugasAuthUserId,
        password: hashedPassword,
        createdAt: now,
        updatedAt: now,
      });
    }

    const [petugasUser] = await db
      .insert(schema.users)
      .values({
        roleId: petugasRoleId,
        fullName: DEMO_PETUGAS_CONFIG.fullName,
        email: DEMO_PETUGAS_CONFIG.email,
        phoneNumber: DEMO_PETUGAS_CONFIG.phoneNumber,
        isDemoAccount: true,
      })
      .onConflictDoUpdate({
        target: schema.users.email,
        set: {
          roleId: petugasRoleId,
          fullName: DEMO_PETUGAS_CONFIG.fullName,
          phoneNumber: DEMO_PETUGAS_CONFIG.phoneNumber,
          isDemoAccount: true,
        },
      })
      .returning({
        userId: schema.users.userId,
        email: schema.users.email,
      });

    console.log("Seeding master fishing zones & fish species...");
    const zoneIds: number[] = [];

    for (const zone of SEED_FISHING_ZONES) {
      const [upsertedZone] = await db
        .insert(schema.fishingZones)
        .values({
          zoneCode: zone.zoneCode,
          zoneName: zone.zoneName,
          centerLat: zone.centerLat,
          centerLng: zone.centerLng,
        })
        .onConflictDoUpdate({
          target: schema.fishingZones.zoneCode,
          set: {
            zoneName: zone.zoneName,
            centerLat: zone.centerLat,
            centerLng: zone.centerLng,
          },
        })
        .returning({ zoneId: schema.fishingZones.zoneId });

      zoneIds.push(upsertedZone.zoneId);
    }

    const datasetEntries = mapKkpDatasetRecords();
    const currentMonth = new Date().getMonth() + 1;
    const effectiveDate = new Date().toISOString().slice(0, 10);
    let seededFishCount = 0;

    for (const entry of datasetEntries) {
      const [upsertedFish] = await db
        .insert(schema.fishSpecies)
        .values({ commonName: entry.commonName })
        .onConflictDoUpdate({
          target: schema.fishSpecies.commonName,
          set: { commonName: entry.commonName },
        })
        .returning({ fishId: schema.fishSpecies.fishId });

      seededFishCount += 1;

      await db
        .insert(schema.fishMarketPrices)
        .values({
          fishId: upsertedFish.fishId,
          portId: pelabuhanratuPortId,
          pricePerKg: entry.pricePerKg.toFixed(2),
          effectiveDate,
          dataSource: entry.dataSource,
          syncedAt: now,
        })
        .onConflictDoUpdate({
          target: [
            schema.fishMarketPrices.fishId,
            schema.fishMarketPrices.portId,
            schema.fishMarketPrices.effectiveDate,
          ],
          set: {
            pricePerKg: entry.pricePerKg.toFixed(2),
            dataSource: entry.dataSource,
            syncedAt: now,
          },
        });

      for (const zoneId of zoneIds) {
        await db
          .insert(schema.zoneFishSeasons)
          .values({
            zoneId,
            fishId: upsertedFish.fishId,
            monthNumber: currentMonth,
            baselineCatchKg: entry.baselineCatchKg.toFixed(2),
          })
          .onConflictDoUpdate({
            target: [
              schema.zoneFishSeasons.zoneId,
              schema.zoneFishSeasons.fishId,
              schema.zoneFishSeasons.monthNumber,
            ],
            set: {
              baselineCatchKg: entry.baselineCatchKg.toFixed(2),
            },
          });
      }
    }

    console.log("Seed Modul 01 selesai:", {
      rolesCount: roleMap.size,
      portsCount: portMap.size,
      zonesCount: zoneIds.length,
      fishSpeciesCount: seededFishCount,
      demoNelayanEmail: demoUser.email,
      demoNelayanUserId: demoUser.userId,
      demoPetugasEmail: petugasUser.email,
      demoPetugasUserId: petugasUser.userId,
      vesselName: DEMO_ACCOUNT_CONFIG.vessel.vesselName,
    });
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Seed Modul 01 gagal:", error);
  process.exit(1);
});
