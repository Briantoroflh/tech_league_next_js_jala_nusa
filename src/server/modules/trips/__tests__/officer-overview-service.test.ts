import { describe, expect, it, vi } from "vitest";
import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type { TripRepository } from "../repository";
import { TripService } from "../service";

describe("TripService.getOfficerOverview", () => {
  it("throws 403 FORBIDDEN when called by NELAYAN", async () => {
    const repo = {
      findActorByEmail: vi.fn().mockResolvedValue({
        userId: 2,
        fullName: "Pak Budi",
        email: "budi@jalanusa.id",
        roleCode: "NELAYAN" as const,
      }),
    } as unknown as TripRepository;

    const notif = {} as NotificationModuleContract;
    const service = new TripService(repo, notif);

    await expect(
      service.getOfficerOverview("budi@jalanusa.id"),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: "FORBIDDEN",
    });
  });

  it("returns aggregated overview and fleet readiness for PETUGAS_DERMAGA", async () => {
    const repo = {
      findActorByEmail: vi.fn().mockResolvedValue({
        userId: 1,
        fullName: "Petugas Posko",
        email: "petugas@jalanusa.id",
        roleCode: "PETUGAS_DERMAGA" as const,
      }),
      getDashboardMetrics: vi.fn().mockResolvedValue({
        totalTrips: 10,
        completedTrips: 7,
        activeTrips: 3,
        overdueTrips: 1,
        successRatePct: 70,
        estimatedProfitThisMonth: 15_000_000,
        actualProfitThisMonth: 12_000_000,
        totalVessels: 12,
        vesselsAtSea: 5,
        vesselOccupancyPct: 42,
      }),
      findActiveTrip: vi.fn().mockResolvedValue(null),
      getOfficerOverviewData: vi.fn().mockResolvedValue({
        overdueAlerts: [],
        activeVoyages: [],
        recentTelegramLogs: [],
        recentResolvedAlerts: [],
        recentCompletedTrips: [],
        ports: ["Dermaga Pelabuhanratu"],
      }),
    } as unknown as TripRepository;

    const notif = {} as NotificationModuleContract;
    const service = new TripService(repo, notif);

    const overview = await service.getOfficerOverview("petugas@jalanusa.id");
    expect(overview.summary.totalVessels).toBe(12);
    expect(overview.fleetReadiness).toEqual({
      totalVessels: 12,
      vesselsAtSea: 5,
      vesselsDocked: 7,
      ports: ["Dermaga Pelabuhanratu"],
    });
  });
});
