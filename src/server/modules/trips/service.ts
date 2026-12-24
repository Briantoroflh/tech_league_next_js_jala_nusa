import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type {
  ActiveTripDto,
  CheckinTripResultDto,
  DashboardSummaryDto,
  ListTripsQueryInput,
  OfficerOverviewDto,
  SavedTripDto,
  SaveTripInputDto,
  TripActorDto,
  TripDetailDto,
  TripListResponseDto,
  TripModuleContract,
  UpdateChecklistInput,
  UpdateChecklistResultDto,
  WatchdogTripContextDto,
} from "./contract";
import { TripModuleError } from "./model/trip-error";
import { calculateEstimatedNetProfit } from "./model/trip-model";
import type { TripActorRecord, TripRepository } from "./repository";

const DASHBOARD_CACHE_TTL_MS = 60_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class TripService implements TripModuleContract {
  private readonly dashboardCache = new Map<
    string,
    CacheEntry<DashboardSummaryDto>
  >();

  constructor(
    private readonly repository: TripRepository,
    private readonly notificationModule: NotificationModuleContract,
  ) {}

  private invalidateDashboardCache(): void {
    this.dashboardCache.clear();
  }

  private async resolveActor(userEmail: string): Promise<TripActorRecord> {
    const actor = await this.repository.findActorByEmail(userEmail);
    if (!actor) {
      throw new TripModuleError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }
    return actor;
  }

  private assertTripAccess(
    actor: TripActorRecord,
    ownership: { captainId: number; vesselOwnerId: number },
  ): boolean {
    const isOwnerOrCaptain =
      ownership.captainId === actor.userId ||
      ownership.vesselOwnerId === actor.userId;

    if (actor.roleCode === "PETUGAS_DERMAGA") {
      return !isOwnerOrCaptain;
    }

    if (!isOwnerOrCaptain) {
      throw new TripModuleError(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki akses ke pelayaran kapal ini.",
      );
    }

    return false;
  }

  async saveTripAndChecklist(input: SaveTripInputDto): Promise<SavedTripDto> {
    const saved = await this.repository.createTripWithChecklist(input);
    this.invalidateDashboardCache();
    return saved;
  }

  async getTripById(tripId: number): Promise<SavedTripDto | null> {
    return this.repository.findById(tripId);
  }

  async getActiveTrip(
    userEmail: string,
    vesselId?: number,
  ): Promise<ActiveTripDto | null> {
    const actor = await this.resolveActor(userEmail);
    return this.repository.findActiveTrip(actor, vesselId);
  }

  async updateChecklist(
    userEmail: string,
    tripId: number,
    input: UpdateChecklistInput,
  ): Promise<UpdateChecklistResultDto> {
    const actor = await this.resolveActor(userEmail);
    const ownership = await this.repository.findTripOwnership(tripId);
    if (!ownership) {
      throw new TripModuleError(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan.",
      );
    }

    this.assertTripAccess(actor, ownership);

    let updatedCount = 0;
    if ("markAllReady" in input) {
      updatedCount = await this.repository.updateAllChecklistItems(
        tripId,
        input.markAllReady,
      );
    } else {
      updatedCount = await this.repository.updateChecklistItem(
        tripId,
        input.itemId,
        input.isChecked,
      );
      if (updatedCount === 0) {
        throw new TripModuleError(
          404,
          "CHECKLIST_ITEM_NOT_FOUND",
          "Item checklist tidak ditemukan pada pelayaran ini.",
        );
      }
    }

    const checklist = await this.repository.getChecklistForTrip(tripId);
    const readyCount = checklist.filter((item) => item.isChecked).length;

    return {
      tripId,
      updatedCount,
      readyCount,
      totalCount: checklist.length,
      checklist,
    };
  }

  async completeTripAndLearn(
    userEmail: string,
    tripId: number,
    actualProfit: number,
  ): Promise<CheckinTripResultDto> {
    const actor = await this.resolveActor(userEmail);
    const ownership = await this.repository.findTripOwnership(tripId);
    if (!ownership) {
      throw new TripModuleError(
        404,
        "TRIP_NOT_FOUND",
        "Pelayaran tidak ditemukan.",
      );
    }

    const isOfficerOverride = this.assertTripAccess(actor, ownership);

    if (ownership.status === "COMPLETED") {
      throw new TripModuleError(
        409,
        "TRIP_ALREADY_COMPLETED",
        "Pelayaran ini sudah selesai dan tercatat Check-In.",
      );
    }

    if (ownership.status === "CANCELLED" || ownership.status === "DRAFT") {
      throw new TripModuleError(
        409,
        "INVALID_TRIP_STATUS",
        "Pelayaran dengan status ini tidak dapat di-Check-In.",
      );
    }

    const txResult = await this.repository.completeTripTransaction({
      tripId,
      checkedInByUserId: actor.userId,
      actualProfit,
      isOfficerOverride,
    });

    this.invalidateDashboardCache();

    const estimatedNetProfit = calculateEstimatedNetProfit({
      estimatedGrossRevenue: ownership.estimatedGrossRevenue,
      fuelLiters: ownership.fuelLiters,
      fuelPricePerLiter: ownership.fuelPricePerLiter,
      iceKg: ownership.iceKg,
      icePricePerKg: ownership.icePricePerKg,
    });

    const profitFormatted = new Intl.NumberFormat("id-ID").format(
      Math.round(actualProfit),
    );
    const messageText = isOfficerOverride
      ? `[INFO JALANUSA] ${ownership.vesselName} dari ${ownership.targetZoneName} telah diverifikasi TIBA & BERSANDAR oleh Petugas Dermaga (${actor.fullName}). Profit aktual: Rp ${profitFormatted}.`
      : `[INFO JALANUSA] Alhamdulillah, ${ownership.vesselName} dari ${ownership.targetZoneName} sudah TIBA & BERSANDAR SELAMAT. Check-In oleh ${actor.fullName}. Profit aktual: Rp ${profitFormatted}.`;

    let telegramNotification: CheckinTripResultDto["telegramNotification"] =
      null;
    try {
      const sent = await this.notificationModule.sendArrivalNotification({
        tripId,
        messageText,
      });
      telegramNotification = {
        notificationId: sent.notificationId,
        deliveryStatus: sent.deliveryStatus,
        simulated: sent.simulated,
        sentAt: sent.sentAt,
      };
    } catch (err) {
      console.error("Failed to send arrival notification:", err);
    }

    return {
      tripId,
      status: "COMPLETED",
      checkedInByUserId: actor.userId,
      checkedInByName: actor.fullName,
      checkedInByRole: actor.roleCode,
      isOfficerOverride,
      actualReturnAt: txResult.actualReturnAt.toISOString(),
      actualProfit,
      estimatedNetProfit,
      profitDelta: Math.round(actualProfit - estimatedNetProfit),
      closedAlertsCount: txResult.closedAlertsCount,
      calibrationTriggered: true,
      telegramNotification,
    };
  }

  async listTrips(
    userEmail: string,
    query: ListTripsQueryInput,
  ): Promise<TripListResponseDto> {
    const actor = await this.resolveActor(userEmail);
    return this.repository.listTrips(actor, query);
  }

  async getTripDetail(
    userEmail: string,
    tripId: number,
  ): Promise<TripDetailDto | null> {
    const actor = await this.resolveActor(userEmail);
    return this.repository.findTripDetail(actor, tripId);
  }

  async getDashboardSummary(userEmail: string): Promise<DashboardSummaryDto> {
    const actor = await this.resolveActor(userEmail);
    const cacheKey = `${actor.roleCode}:${actor.userId}`;
    const cached = this.dashboardCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    const [metrics, activeTrip] = await Promise.all([
      this.repository.getDashboardMetrics(actor),
      this.repository.findActiveTrip(actor),
    ]);

    const summary: DashboardSummaryDto = {
      ...metrics,
      activeTrip,
      generatedAt: new Date().toISOString(),
    };

    this.dashboardCache.set(cacheKey, {
      value: summary,
      expiresAt: Date.now() + DASHBOARD_CACHE_TTL_MS,
    });

    return summary;
  }

  async getOfficerOverview(userEmail: string): Promise<OfficerOverviewDto> {
    const actor = await this.resolveActor(userEmail);
    if (actor.roleCode !== "PETUGAS_DERMAGA") {
      throw new TripModuleError(
        403,
        "FORBIDDEN",
        "Hanya PETUGAS_DERMAGA yang berwenang mengakses ringkasan posko dermaga.",
      );
    }

    const [summary, overview] = await Promise.all([
      this.getDashboardSummary(userEmail),
      this.repository.getOfficerOverviewData(),
    ]);

    return {
      summary,
      overdueAlerts: overview.overdueAlerts,
      activeVoyages: overview.activeVoyages,
      recentTelegramLogs: overview.recentTelegramLogs,
      recentResolvedAlerts: overview.recentResolvedAlerts,
      recentCompletedTrips: overview.recentCompletedTrips,
      fleetReadiness: {
        totalVessels: summary.totalVessels,
        vesselsAtSea: summary.vesselsAtSea,
        vesselsDocked: Math.max(0, summary.totalVessels - summary.vesselsAtSea),
        ports: overview.ports,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  async resolveActorByEmail(userEmail: string): Promise<TripActorDto | null> {
    return this.repository.findActorByEmail(userEmail);
  }

  async getWatchdogTripContext(
    tripId: number,
  ): Promise<WatchdogTripContextDto | null> {
    return this.repository.findWatchdogTripContext(tripId);
  }

  async markTripOverdue(tripId: number): Promise<boolean> {
    const updated = await this.repository.markTripOverdue(tripId);
    if (updated) this.invalidateDashboardCache();
    return updated;
  }

  async closeTripFromWatchdog(tripId: number): Promise<boolean> {
    const updated = await this.repository.closeTripFromWatchdog(tripId);
    if (updated) this.invalidateDashboardCache();
    return updated;
  }

  async listOverdueCandidates(
    graceMinutes: number,
  ): Promise<WatchdogTripContextDto[]> {
    return this.repository.listOverdueCandidates(graceMinutes);
  }
}
