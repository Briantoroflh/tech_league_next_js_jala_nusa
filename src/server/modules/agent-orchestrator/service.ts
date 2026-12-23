import crypto from "node:crypto";
import { InMemoryRunner } from "@google/adk";
import { AgentOrchestratorModuleError } from "./errors";
import type { AgentTraceModuleContract } from "@/server/modules/agent-trace/contract";
import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";
import type { MarketSyncModuleContract } from "@/server/modules/market-sync/contract";
import type { NotificationModuleContract } from "@/server/modules/notifications/contract";
import type {
  EvaluateZonesResponseDto,
  TripPlannerModuleContract,
  ZoneEvaluationDto,
} from "@/server/modules/trip-planner/contract";
import type { TripModuleContract } from "@/server/modules/trips/contract";
import type { VesselModuleContract } from "@/server/modules/vessels/contract";
import { buildTripPlannerSequentialAgent } from "./agents/trip-planner-workflow";
import type {
  AgentOrchestratorModuleContract,
  ApproveTripRequestDto,
  ApproveTripResponseDto,
  PendingPlanItemDto,
  PlanTripRequestDto,
  PlanTripResponseDto,
} from "./contract";
import type { TripPlanDraftModel } from "./model/trip-plan-draft-model";
import type { AgentOrchestratorRepository } from "./repository";

const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEFAULT_OPENROUTER_MODEL =
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free";

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

function safetyLabel(status: ZoneEvaluationDto["safetyStatus"]): string {
  if (status === "HIJAU_AMAN") return "AMAN";
  if (status === "KUNING_WASPADA") return "WASPADA";
  return "BAHAYA";
}

function buildScheduleIso(
  departureHHMM: string,
  durationHours: number,
): { plannedDepartureAt: string; estimatedReturnAt: string } {
  const [hStr = "04", mStr = "30"] = departureHHMM.split(":");
  const hour = Number(hStr);
  const minute = Number(mStr);

  const now = new Date();
  const jakartaDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const hh = String(Number.isFinite(hour) ? hour : 4).padStart(2, "0");
  const mm = String(Number.isFinite(minute) ? minute : 30).padStart(2, "0");
  const startDate = new Date(`${jakartaDate}T${hh}:${mm}:00+07:00`);
  const endDate = new Date(startDate.getTime() + durationHours * 3_600_000);

  return {
    plannedDepartureAt: startDate.toISOString(),
    estimatedReturnAt: endDate.toISOString(),
  };
}

function buildDeterministicBrief(evaluation: EvaluateZonesResponseDto): string {
  const safeReachable = evaluation.zones
    .filter((z) => z.reachable && !z.blockedByDanger)
    .sort((a, b) => b.netProfit - a.netProfit);
  const recommended = safeReachable[0] ?? evaluation.zones[0];
  const otherSafe = safeReachable.slice(1);
  const avoided = evaluation.zones.filter((z) => z.blockedByDanger);
  const unreachable = evaluation.zones.filter(
    (z) => !z.blockedByDanger && !z.reachable,
  );

  if (!recommended) {
    return "Belum ada data zona yang dapat dievaluasi saat ini.";
  }

  const p1 = `Berdasarkan analisis untuk ${evaluation.vesselName} dari ${evaluation.homePortName} dengan modal ${evaluation.fuelLiters} L solar dan ${evaluation.iceKg} kg es batu (berangkat ${evaluation.departureTime} WIB, estimasi pulang ${evaluation.returnEta} WIB, radius aman ~${evaluation.maxRadiusKm} km), rekomendasi perencanaan zona utama jatuh pada ${recommended.zoneCode} (${recommended.zoneName}) yang berjarak ${recommended.distanceKm} km dengan kondisi ombak ${recommended.waveHeightM.toFixed(1).replace(".", ",")} m dan angin ${recommended.windSpeedKnots} knot (${safetyLabel(recommended.safetyStatus)}).`;

  const comparisonParts: string[] = [];
  if (otherSafe.length > 0) {
    comparisonParts.push(
      `Dibandingkan zona layak lainnya, ${otherSafe
        .map(
          (z) =>
            `${z.zoneCode} hanya menghasilkan estimasi bersih ${formatRupiah(z.netProfit)} dengan ombak ${z.waveHeightM.toFixed(1).replace(".", ",")} m`,
        )
        .join(", sedangkan ")}`,
    );
  }
  if (avoided.length > 0) {
    comparisonParts.push(
      `${avoided
        .map(
          (z) =>
            `${z.zoneCode} (${z.waveHeightM.toFixed(1).replace(".", ",")} m)`,
        )
        .join(", ")} otomatis dihindari karena melebihi batas ombak aman >1,8 m`,
    );
  }
  if (unreachable.length > 0) {
    comparisonParts.push(
      `${unreachable.map((z) => z.zoneCode).join(", ")} belum terjangkau oleh modal solar saat ini`,
    );
  }

  const p2 = `Zona ini berpotensi menghasilkan tangkapan ${recommended.targets.join(" & ")} sekitar ~${recommended.catchKg} kg dengan harga TPI terbaru ${formatRupiah(recommended.tpiPricePerKg)}/kg (nilai kotor ${formatRupiah(recommended.grossIncome)}). Setelah dikurangi biaya solar ${formatRupiah(recommended.fuelCost)} dan es batu ${formatRupiah(recommended.iceCost)}, estimasi untung bersihnya mencapai ${formatRupiah(recommended.netProfit)}.${comparisonParts.length > 0 ? ` ${comparisonParts.join(". ")}.` : ""}`;

  const p3 = `Seluruh rekomendasi perencanaan zona di atas masih menunggu persetujuan Anda — jadwal pelayaran belum disimpan dan laporan keberangkatan ke Grup Posko Telegram belum dikirim sampai tombol "Setujui Rencana Melaut" ditekan.`;

  return `${p1}\n\n${p2}\n\n${p3}`;
}

function buildTelegramPreview(input: {
  vesselName: string;
  captainName: string;
  zone: ZoneEvaluationDto;
  departureTime: string;
  returnEta: string;
}): string {
  return `[LAPORAN KEBERANGKATAN - JALANUSA] ${input.vesselName} (${input.captainName}) menuju ${input.zone.zoneCode} (${input.zone.zoneName}) — Target: ${input.zone.targets.join(" & ")}. Cuaca: Ombak ${input.zone.waveHeightM.toFixed(1).replace(".", ",")} m (${safetyLabel(input.zone.safetyStatus)}). Berangkat ${input.departureTime} WIB | Estimasi Pulang ${input.returnEta} WIB.`;
}

function buildWhatsappSummary(input: {
  vesselName: string;
  captainName: string;
  zone: ZoneEvaluationDto;
  departureTime: string;
  returnEta: string;
}): string {
  return [
    `Info Melaut — ${input.vesselName}`,
    `Nakhoda: ${input.captainName}`,
    `Tujuan: ${input.zone.zoneCode} (${input.zone.zoneName})`,
    `Target Ikan: ${input.zone.targets.join(" & ")}`,
    `Cuaca: Ombak ${input.zone.waveHeightM.toFixed(1).replace(".", ",")} m (${safetyLabel(input.zone.safetyStatus)})`,
    `Berangkat: ${input.departureTime} WIB · Estimasi Pulang: ${input.returnEta} WIB`,
  ].join("\n");
}

export class AgentOrchestratorService
  implements AgentOrchestratorModuleContract
{
  constructor(
    private readonly repository: AgentOrchestratorRepository,
    private readonly vesselModule: VesselModuleContract,
    private readonly marketSyncModule: MarketSyncModuleContract,
    private readonly marineWeatherModule: MarineWeatherModuleContract,
    private readonly tripPlannerModule: TripPlannerModuleContract,
    private readonly tripModule: TripModuleContract,
    private readonly notificationModule: NotificationModuleContract,
    private readonly agentTraceModule: AgentTraceModuleContract,
  ) {}

  async runPlanningWorkflow(
    userEmail: string,
    input: PlanTripRequestDto,
  ): Promise<PlanTripResponseDto> {
    const user = await this.repository.findUserByEmail(userEmail);
    if (!user) {
      throw new AgentOrchestratorModuleError(
        404,
        "USER_NOT_FOUND",
        "Pengguna tidak ditemukan.",
      );
    }

    const sessionId = crypto.randomUUID();
    const modelUsed =
      process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
    const simulateStorm = Boolean(input.simulateStorm);

    const jobId = await this.repository.createPlanningJob({
      sessionId,
      userId: user.userId,
      payload: {
        vesselId: input.vesselId,
        fuelLiters: input.fuelLiters,
        iceKg: input.iceKg,
        departureTime: input.departureTime,
        durationHours: input.durationHours,
        simulateStorm,
        modelUsed,
      },
    });

    let adkExecuted = false;
    let adkBrief: string | null = null;
    let stepOrder = 1;

    try {
      // 1) Jalankan workflow ADK SequentialAgent dengan model OpenRouter
      const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
      if (openRouterKey) {
        try {
          const workflowAgent = buildTripPlannerSequentialAgent({
            vesselModule: this.vesselModule,
            marketSyncModule: this.marketSyncModule,
            marineWeatherModule: this.marineWeatherModule,
            tripPlannerModule: this.tripPlannerModule,
            modelName: modelUsed,
          });

          const runner = new InMemoryRunner({
            agent: workflowAgent,
            appName: "jalanusa_trip_planner",
          });

          const adkSession = await runner.sessionService.createSession({
            appName: "jalanusa_trip_planner",
            userId: String(user.userId),
            sessionId,
          });

          const prompt = [
            "Jalankan perencanaan melaut berurutan untuk parameter berikut:",
            `- vesselId: ${input.vesselId}`,
            `- fuelLiters: ${input.fuelLiters}`,
            `- iceKg: ${input.iceKg}`,
            `- departureTime: ${input.departureTime}`,
            `- durationHours: ${input.durationHours}`,
            `- simulateStorm: ${simulateStorm}`,
          ].join("\n");

          let lastAdvisorText = "";
          let toolCallCount = 0;

          for await (const event of runner.runAsync({
            userId: String(user.userId),
            sessionId: adkSession.id,
            newMessage: {
              role: "user",
              parts: [{ text: prompt }],
            },
          })) {
            const eventWithError = event as { errorMessage?: string };
            if (eventWithError.errorMessage) {
              throw new Error(eventWithError.errorMessage);
            }

            const author = event.author ?? "adk_workflow";
            const parts = event.content?.parts ?? [];

            for (const part of parts) {
              if (part.functionCall?.name) {
                toolCallCount += 1;
                await this.agentTraceModule.recordTrace({
                  sessionId,
                  stepOrder,
                  toolName: part.functionCall.name,
                  status: "PROCESSING",
                  payloadMetadata: {
                    author,
                    args: part.functionCall.args ?? {},
                    source: "adk_sequential_agent",
                  },
                });
                await this.repository.upsertJobTrace({
                  jobId,
                  stepOrder,
                  stepName: `${author}:${part.functionCall.name}`,
                  status: "STARTED",
                  traceMetadata: { args: part.functionCall.args ?? {} },
                });
                stepOrder += 1;
              }

              if (part.functionResponse?.name) {
                await this.agentTraceModule.recordTrace({
                  sessionId,
                  stepOrder,
                  toolName: part.functionResponse.name,
                  status: "COMPLETED",
                  payloadMetadata: {
                    author,
                    source: "adk_sequential_agent",
                  },
                });
                await this.repository.upsertJobTrace({
                  jobId,
                  stepOrder,
                  stepName: `${author}:${part.functionResponse.name}`,
                  status: "COMPLETED",
                });
                stepOrder += 1;
              }

              if (part.text && author === "planner_advisor_agent") {
                lastAdvisorText += part.text;
              }
            }
          }

          const cleaned = lastAdvisorText.trim();
          if (cleaned.length >= 20) {
            adkBrief = cleaned;
          }
          adkExecuted = toolCallCount > 0 || adkBrief !== null;
        } catch (adkError) {
          // Graceful fallback agar perencanaan tetap selesai dengan angka deterministik
          await this.agentTraceModule.recordTrace({
            sessionId,
            stepOrder,
            toolName: "adk_openrouter_fallback",
            status: "FAILED",
            payloadMetadata: {
              modelUsed,
              error:
                adkError instanceof Error
                  ? adkError.message
                  : "ADK OpenRouter gagal dijalankan",
            },
          });
          stepOrder += 1;
        }
      }

      // 2) Evaluasi resmi deterministik dari contract modul (anti-halusinasi angka profit & cuaca)
      if (!adkExecuted) {
        const vessel = await this.vesselModule.getVesselById(input.vesselId);
        if (!vessel) {
          throw new AgentOrchestratorModuleError(
            404,
            "VESSEL_NOT_FOUND",
            `Kapal #${input.vesselId} tidak ditemukan.`,
          );
        }

        await this.agentTraceModule.recordTrace({
          sessionId,
          stepOrder,
          toolName: "get_vessel_and_range",
          status: "COMPLETED",
          payloadMetadata: {
            vesselId: vessel.vesselId,
            vesselName: vessel.vesselName,
            fuelLiters: input.fuelLiters,
            source: "deterministic_fallback",
          },
        });
        await this.repository.upsertJobTrace({
          jobId,
          stepOrder,
          stepName: "get_vessel_and_range",
          status: "COMPLETED",
        });
        stepOrder += 1;

        await this.marketSyncModule.syncMarketData(
          vessel.homePort.portId,
          false,
        );
        await this.agentTraceModule.recordTrace({
          sessionId,
          stepOrder,
          toolName: "sync_fish_market_data",
          status: "COMPLETED",
          payloadMetadata: {
            portId: vessel.homePort.portId,
            source: "deterministic_fallback",
          },
        });
        await this.repository.upsertJobTrace({
          jobId,
          stepOrder,
          stepName: "sync_fish_market_data",
          status: "COMPLETED",
        });
        stepOrder += 1;

        await this.marineWeatherModule.getZonesWithWeather({
          simulateStorm,
          refresh: true,
        });
        await this.agentTraceModule.recordTrace({
          sessionId,
          stepOrder,
          toolName: "get_marine_weather",
          status: "COMPLETED",
          payloadMetadata: {
            simulateStorm,
            source: "deterministic_fallback",
          },
        });
        await this.repository.upsertJobTrace({
          jobId,
          stepOrder,
          stepName: "get_marine_weather",
          status: "COMPLETED",
        });
        stepOrder += 1;
      }

      const evaluation = await this.tripPlannerModule.evaluateZones({
        vesselId: input.vesselId,
        fuelLiters: input.fuelLiters,
        iceKg: input.iceKg,
        departureTime: input.departureTime,
        durationHours: input.durationHours,
        simulateStorm,
      });

      if (!adkExecuted) {
        await this.agentTraceModule.recordTrace({
          sessionId,
          stepOrder,
          toolName: "calculate_trip_profit",
          status: "COMPLETED",
          payloadMetadata: {
            recommendedZoneId: evaluation.recommendedZoneId,
            maxRadiusKm: evaluation.maxRadiusKm,
            source: "deterministic_fallback",
          },
        });
        await this.repository.upsertJobTrace({
          jobId,
          stepOrder,
          stepName: "calculate_trip_profit",
          status: "COMPLETED",
        });
        stepOrder += 1;
      }

      const recommendedZone =
        evaluation.zones.find(
          (z) => z.zoneId === evaluation.recommendedZoneId,
        ) ?? evaluation.zones[0];

      const aiBrief = adkBrief ?? buildDeterministicBrief(evaluation);
      const telegramPreview = recommendedZone
        ? buildTelegramPreview({
            vesselName: evaluation.vesselName,
            captainName: user.fullName,
            zone: recommendedZone,
            departureTime: evaluation.departureTime,
            returnEta: evaluation.returnEta,
          })
        : "[LAPORAN KEBERANGKATAN - JALANUSA] Belum ada zona aman yang tersedia.";

      const schedule = buildScheduleIso(
        evaluation.departureTime,
        evaluation.durationHours,
      );

      const now = new Date();
      const draft: TripPlanDraftModel = {
        sessionId,
        userId: user.userId,
        vesselId: evaluation.vesselId,
        vesselName: evaluation.vesselName,
        homePortId:
          (await this.vesselModule.getVesselById(evaluation.vesselId))?.homePort
            .portId ?? 1,
        homePortName: evaluation.homePortName,
        fuelLiters: evaluation.fuelLiters,
        iceKg: evaluation.iceKg,
        fuelPricePerLiter: evaluation.fuelPricePerLiter,
        icePricePerKg: evaluation.icePricePerKg,
        departureTime: evaluation.departureTime,
        durationHours: evaluation.durationHours,
        returnEta: evaluation.returnEta,
        plannedDepartureAt: schedule.plannedDepartureAt,
        estimatedReturnAt: schedule.estimatedReturnAt,
        simulateStorm: evaluation.simulateStorm,
        maxRadiusKm: evaluation.maxRadiusKm,
        recommendedZoneId: evaluation.recommendedZoneId,
        zones: evaluation.zones,
        aiBrief,
        telegramPreview,
        modelUsed,
        status: "WAITING_HITL",
        createdAt: now.toISOString(),
        expiresAt: new Date(now.getTime() + DRAFT_TTL_MS).toISOString(),
      };

      // 3) BERHENTI STRICT di gerbang HITL (tidak menyimpan trip atau kirim Telegram)
      await this.repository.markJobWaitingHitl(jobId, draft);
      await this.agentTraceModule.recordTrace({
        sessionId,
        stepOrder,
        toolName: "await_captain_approval",
        status: "WAITING_HITL",
        payloadMetadata: {
          recommendedZoneId: draft.recommendedZoneId,
          adkExecuted,
          modelUsed,
        },
      });
      await this.repository.upsertJobTrace({
        jobId,
        stepOrder,
        stepName: "await_captain_approval",
        status: "WAITING_HITL",
        message: "Menunggu persetujuan nakhoda sebelum simpan trip & kirim Telegram.",
      });

      const traces = await this.agentTraceModule.getTracesBySession(sessionId);

      return {
        sessionId,
        status: "WAITING_HITL",
        vesselId: draft.vesselId,
        vesselName: draft.vesselName,
        homePortName: draft.homePortName,
        recommendedZoneId: draft.recommendedZoneId,
        departureTime: draft.departureTime,
        durationHours: draft.durationHours,
        returnEta: draft.returnEta,
        maxRadiusKm: draft.maxRadiusKm,
        simulateStorm: draft.simulateStorm,
        zones: draft.zones,
        aiBrief: draft.aiBrief,
        telegramPreview: draft.telegramPreview,
        modelUsed,
        adkExecuted,
        traces,
      };
    } catch (error) {
      await this.repository.markJobFailed(
        jobId,
        error instanceof Error ? error.message : "Gagal menjalankan workflow AI.",
      );
      throw error;
    }
  }

  async approvePlannedTrip(
    userEmail: string,
    input: ApproveTripRequestDto,
    idempotencyKey?: string,
  ): Promise<ApproveTripResponseDto> {
    const user = await this.repository.findUserByEmail(userEmail);
    if (!user) {
      throw new AgentOrchestratorModuleError(
        404,
        "USER_NOT_FOUND",
        "Pengguna tidak ditemukan.",
      );
    }

    const job = await this.repository.findPlanningJobBySessionId(
      input.sessionId,
    );
    if (!job || !job.result) {
      throw new AgentOrchestratorModuleError(
        404,
        "PLAN_SESSION_NOT_FOUND",
        "Sesi perencanaan tidak ditemukan atau sudah kedaluwarsa.",
      );
    }

    const draft = job.result;

    // Idempotent replay jika sesi ini sudah pernah disetujui
    if (job.status === "COMPLETED" && job.tripId) {
      const existingTrip = await this.tripModule.getTripById(job.tripId);
      const selectedZone =
        draft.zones.find((z) => z.zoneId === input.selectedZoneId) ??
        draft.zones[0];
      if (existingTrip && selectedZone) {
        const traces = await this.agentTraceModule.getTracesBySession(
          input.sessionId,
        );
        return {
          sessionId: input.sessionId,
          trip: existingTrip,
          notification: null,
          whatsappSummary: buildWhatsappSummary({
            vesselName: draft.vesselName,
            captainName: user.fullName,
            zone: selectedZone,
            departureTime: draft.departureTime,
            returnEta: draft.returnEta,
          }),
          idempotentReplay: true,
          traces,
        };
      }
    }

    const createdAtMs = new Date(draft.createdAt).getTime();
    const isExpired = Number.isFinite(createdAtMs)
      ? Date.now() - createdAtMs > DRAFT_TTL_MS
      : new Date(draft.expiresAt).getTime() < Date.now();
    if (isExpired) {
      throw new AgentOrchestratorModuleError(
        410,
        "PLAN_SESSION_EXPIRED",
        "Draft perencanaan sudah kedaluwarsa. Silakan jalankan Tanya AI ulang.",
      );
    }

    const selectedZone = draft.zones.find(
      (z) => z.zoneId === input.selectedZoneId,
    );
    if (!selectedZone) {
      throw new AgentOrchestratorModuleError(
        400,
        "ZONE_NOT_IN_DRAFT",
        `Zona #${input.selectedZoneId} tidak ditemukan di draft perencanaan.`,
      );
    }

    if (
      selectedZone.safetyStatus === "MERAH_BAHAYA" ||
      selectedZone.blockedByDanger
    ) {
      throw new AgentOrchestratorModuleError(
        400,
        "ZONE_UNSAFE",
        `Zona ${selectedZone.zoneCode} berstatus MERAH BAHAYA (>1,8 m) dan tidak dapat disetujui.`,
      );
    }

    if (!selectedZone.reachable) {
      throw new AgentOrchestratorModuleError(
        400,
        "ZONE_UNREACHABLE",
        `Zona ${selectedZone.zoneCode} di luar jangkauan solar (${draft.fuelLiters} L).`,
      );
    }

    // Atomic DB lock mencegah double-click / double approve
    const locked = await this.repository.claimApprovalLock(job.jobId);
    if (!locked) {
      throw new AgentOrchestratorModuleError(
        409,
        "APPROVAL_IN_PROGRESS",
        "Persetujuan untuk sesi ini sedang diproses atau sudah selesai.",
      );
    }

    try {
      const savedTrip = await this.tripModule.saveTripAndChecklist({
        vesselId: draft.vesselId,
        captainId: user.userId,
        departurePortId: draft.homePortId,
        targetZoneId: selectedZone.zoneId,
        targetFishNames: selectedZone.targets,
        fuelLiters: draft.fuelLiters,
        fuelPricePerLiter: draft.fuelPricePerLiter,
        iceKg: draft.iceKg,
        icePricePerKg: draft.icePricePerKg,
        plannedDepartureAt: draft.plannedDepartureAt,
        estimatedReturnAt: draft.estimatedReturnAt,
        estimatedGrossRevenue: selectedZone.grossIncome,
      });

      const telegramText = buildTelegramPreview({
        vesselName: draft.vesselName,
        captainName: user.fullName,
        zone: selectedZone,
        departureTime: draft.departureTime,
        returnEta: draft.returnEta,
      });

      // Partial failure handling: trip tetap tersimpan meski Telegram gagal
      const notification =
        await this.notificationModule.sendDepartureNotification({
          tripId: savedTrip.tripId,
          messageText: telegramText,
        });

      const existingTraces = await this.agentTraceModule.getTracesBySession(
        input.sessionId,
      );
      const nextStep =
        existingTraces.reduce((max, t) => Math.max(max, t.stepOrder), 0) + 1;

      await this.agentTraceModule.recordTrace({
        sessionId: input.sessionId,
        tripId: savedTrip.tripId,
        stepOrder: nextStep,
        toolName: "save_trip_and_checklist",
        status: "COMPLETED",
        payloadMetadata: {
          tripId: savedTrip.tripId,
          checklistCount: savedTrip.checklistCount,
          idempotencyKey: idempotencyKey ?? null,
        },
      });

      await this.agentTraceModule.recordTrace({
        sessionId: input.sessionId,
        tripId: savedTrip.tripId,
        stepOrder: nextStep + 1,
        toolName: "send_posko_telegram",
        status:
          notification.deliveryStatus === "SENT" ? "COMPLETED" : "FAILED",
        payloadMetadata: {
          notificationId: notification.notificationId,
          deliveryStatus: notification.deliveryStatus,
          simulated: notification.simulated,
          errorMessage: notification.errorMessage,
        },
      });

      const updatedDraft: TripPlanDraftModel = {
        ...draft,
        status: "APPROVED",
        approvedTripId: savedTrip.tripId,
      };
      await this.repository.markJobApproved(
        job.jobId,
        savedTrip.tripId,
        updatedDraft,
      );

      await this.repository.upsertJobTrace({
        jobId: job.jobId,
        stepOrder: nextStep,
        stepName: "approve_trip_hitl",
        status: "COMPLETED",
        message: `Trip #${savedTrip.tripId} disetujui. Status Telegram: ${notification.deliveryStatus}.`,
      });

      const traces = await this.agentTraceModule.getTracesBySession(
        input.sessionId,
      );

      return {
        sessionId: input.sessionId,
        trip: savedTrip,
        notification,
        whatsappSummary: buildWhatsappSummary({
          vesselName: draft.vesselName,
          captainName: user.fullName,
          zone: selectedZone,
          departureTime: draft.departureTime,
          returnEta: draft.returnEta,
        }),
        idempotentReplay: false,
        traces,
      };
    } catch (error) {
      await this.repository.releaseApprovalLock(job.jobId);
      throw error;
    }
  }

  async listPendingPlans(
    userEmail: string,
    vesselId?: number,
  ): Promise<PendingPlanItemDto[]> {
    const user = await this.repository.findUserWithRoleByEmail(userEmail);
    if (!user) {
      throw new AgentOrchestratorModuleError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    const isPetugas = user.roleCode === "PETUGAS_DERMAGA";
    const rows = await this.repository.findPendingPlanningJobs({
      triggeredByUserId: isPetugas ? undefined : user.userId,
      vesselId,
      limit: 30,
    });

    const nowMs = Date.now();
    const items: PendingPlanItemDto[] = [];

    for (const row of rows) {
      const draft = row.result;
      if (!draft || draft.status !== "WAITING_HITL") continue;

      const createdAtMs = new Date(draft.createdAt).getTime();
      if (Number.isFinite(createdAtMs) && nowMs - createdAtMs > DRAFT_TTL_MS) {
        continue;
      }

      items.push({
        sessionId: draft.sessionId,
        status: "WAITING_HITL",
        vesselId: draft.vesselId,
        vesselName: draft.vesselName,
        homePortName: draft.homePortName,
        fuelLiters: draft.fuelLiters,
        iceKg: draft.iceKg,
        departureTime: draft.departureTime,
        durationHours: draft.durationHours,
        returnEta: draft.returnEta,
        plannedDepartureAt: draft.plannedDepartureAt,
        estimatedReturnAt: draft.estimatedReturnAt,
        simulateStorm: draft.simulateStorm,
        maxRadiusKm: draft.maxRadiusKm,
        recommendedZoneId: draft.recommendedZoneId,
        zones: draft.zones,
        aiBrief: draft.aiBrief,
        telegramPreview: draft.telegramPreview,
        modelUsed: draft.modelUsed,
        createdAt: draft.createdAt,
        expiresAt: draft.expiresAt,
      });
    }

    return items;
  }

  async deletePendingPlan(
    userEmail: string,
    sessionId: string,
  ): Promise<{ sessionId: string; deleted: true }> {
    const user = await this.repository.findUserWithRoleByEmail(userEmail);
    if (!user) {
      throw new AgentOrchestratorModuleError(
        404,
        "USER_NOT_FOUND",
        "Profil pengguna tidak ditemukan.",
      );
    }

    const job = await this.repository.findPlanningJobBySessionId(sessionId);
    if (!job) {
      throw new AgentOrchestratorModuleError(
        404,
        "PLAN_SESSION_NOT_FOUND",
        "Draft perencanaan tidak ditemukan.",
      );
    }

    if (job.status !== "WAITING_HITL") {
      throw new AgentOrchestratorModuleError(
        409,
        "PLAN_NOT_DELETABLE",
        "Hanya rencana berstatus menunggu izin nelayan yang dapat dihapus.",
      );
    }

    const isPetugas = user.roleCode === "PETUGAS_DERMAGA";
    const isOwner =
      job.triggeredBy === user.userId || job.result?.userId === user.userId;
    if (!isPetugas && !isOwner) {
      throw new AgentOrchestratorModuleError(
        403,
        "FORBIDDEN",
        "Anda tidak memiliki izin untuk menghapus rencana ini.",
      );
    }

    const cancelled = await this.repository.cancelPendingPlanningJob(job.jobId);
    if (!cancelled) {
      throw new AgentOrchestratorModuleError(
        409,
        "PLAN_NOT_DELETABLE",
        "Rencana sudah berubah status dan tidak dapat dihapus.",
      );
    }

    return { sessionId, deleted: true };
  }
}
