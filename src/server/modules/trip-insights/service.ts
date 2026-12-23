import { createHash } from "node:crypto";
import type {
  TripListItemDto,
  TripModuleContract,
} from "@/server/modules/trips/contract";

export class TripInsightsModuleError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "TripInsightsModuleError";
  }
}
import type { TripInsightsModuleContract } from "./contract";
import type { TripInsightItemDto } from "./dto/trip-insight-item-dto";
import type { TripInsightResponseDto } from "./dto/trip-insight-response-dto";
import type {
  TripInsightBaselineSummary,
  TripInsightContextModel,
  TripInsightTargetSummary,
  TripInsightTimeSlotSummary,
  TripInsightZoneSummary,
} from "./model/trip-insight-context-model";
import {
  buildInsightSystemPrompt,
  buildInsightUserPrompt,
} from "./prompt/build-insight-prompt";
import type { TripInsightsRepository } from "./repository";
import {
  type GetTripInsightQueryInput,
  llmInsightPayloadSchema,
} from "./validation/get-trip-insight-validation";

const DEFAULT_OPENROUTER_MODEL = "google/gemini-2.5-flash";

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

function parseDurationHours(durationLabel: string): number {
  const hoursMatch = durationLabel.match(/(\d+)\s*j/i);
  const minsMatch = durationLabel.match(/(\d+)\s*m/i);
  const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
  const mins = minsMatch ? Number(minsMatch[1]) : 0;
  const total = hours + mins / 60;
  return total > 0 ? Number(total.toFixed(1)) : 1;
}

function formatTimeHm(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "05:00";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).format(d);
  return formatted.replace(".", ":");
}

function parseMinutesFromIso(isoDate: string): number | null {
  const hm = formatTimeHm(isoDate);
  const match = hm.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatMinutesToHm(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = String(Math.floor(normalized / 60)).padStart(2, "0");
  const m = String(normalized % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function getDepartureSlot(isoDate: string): { label: string; range: string } {
  const minutes = parseMinutesFromIso(isoDate) ?? 300;
  const hour = Math.floor(minutes / 60);
  if (hour < 5) return { label: "Dini Hari", range: "03:00-04:59" };
  if (hour < 6) return { label: "Pagi Awal", range: "05:00-05:59" };
  return { label: "Pagi", range: ">= 06:00" };
}

function resolveProfit(item: TripListItemDto): number {
  return item.actualProfit ?? item.estimatedNetProfit;
}

function toTargetSummary(item: TripListItemDto): TripInsightTargetSummary {
  const profit = resolveProfit(item);
  const durationHours = parseDurationHours(item.durationLabel);
  return {
    tripId: item.tripId,
    tripCode: item.tripCode,
    vesselName: item.vesselName,
    status: item.status,
    zoneCode: item.targetZoneCode,
    zoneName: item.targetZoneName,
    targetFishes: item.targetFishes,
    profit,
    fuelLiters: Math.round(item.fuelLiters),
    iceKg: Math.round(item.iceKg),
    distanceKm: Math.round(item.distanceKm),
    durationLabel: item.durationLabel,
    durationHours,
    departureTime: formatTimeHm(item.plannedDepartureAt),
    returnTime: formatTimeHm(item.actualReturnAt ?? item.estimatedReturnAt),
    profitPerLiter:
      item.fuelLiters > 0 ? Math.round(profit / item.fuelLiters) : 0,
    profitPerHour: Math.round(profit / durationHours),
  };
}

function buildBaseline(items: TripListItemDto[]): TripInsightBaselineSummary {
  const count = items.length;
  if (count === 0) {
    return {
      tripCount: 0,
      totalProfit: 0,
      avgProfit: 0,
      avgFuelLiters: 0,
      avgIceKg: 0,
      avgDistanceKm: 0,
      avgDurationHours: 0,
      avgProfitPerLiter: 0,
      avgProfitPerHour: 0,
      earliestDeparture: "-",
      latestDeparture: "-",
      avgReturnTime: "-",
      topFish: null,
      zones: [],
      departureSlots: [],
    };
  }

  const totalProfit = items.reduce((sum, v) => sum + resolveProfit(v), 0);
  const totalFuel = items.reduce((sum, v) => sum + v.fuelLiters, 0);
  const totalIce = items.reduce((sum, v) => sum + v.iceKg, 0);
  const totalDistance = items.reduce((sum, v) => sum + v.distanceKm, 0);
  const totalHours = items.reduce(
    (sum, v) => sum + parseDurationHours(v.durationLabel),
    0,
  );

  const depMinutes = items
    .map((v) => parseMinutesFromIso(v.plannedDepartureAt))
    .filter((m): m is number => m !== null);
  const retMinutes = items
    .map((v) => parseMinutesFromIso(v.actualReturnAt ?? v.estimatedReturnAt))
    .filter((m): m is number => m !== null);

  const zoneMap = new Map<
    string,
    { zoneCode: string; zoneName: string; count: number; profit: number; fuel: number }
  >();
  const fishMap = new Map<string, { name: string; count: number; profit: number }>();
  const slotMap = new Map<
    string,
    { label: string; range: string; count: number; profit: number; hours: number }
  >();

  for (const item of items) {
    const profit = resolveProfit(item);
    const hours = parseDurationHours(item.durationLabel);

    const z = zoneMap.get(item.targetZoneCode);
    if (z) {
      z.count += 1;
      z.profit += profit;
      z.fuel += item.fuelLiters;
    } else {
      zoneMap.set(item.targetZoneCode, {
        zoneCode: item.targetZoneCode,
        zoneName: item.targetZoneName,
        count: 1,
        profit,
        fuel: item.fuelLiters,
      });
    }

    for (const fish of item.targetFishes) {
      const f = fishMap.get(fish);
      if (f) {
        f.count += 1;
        f.profit += profit;
      } else {
        fishMap.set(fish, { name: fish, count: 1, profit });
      }
    }

    const slot = getDepartureSlot(item.plannedDepartureAt);
    const s = slotMap.get(slot.label);
    if (s) {
      s.count += 1;
      s.profit += profit;
      s.hours += hours;
    } else {
      slotMap.set(slot.label, {
        label: slot.label,
        range: slot.range,
        count: 1,
        profit,
        hours,
      });
    }
  }

  const zones: TripInsightZoneSummary[] = Array.from(zoneMap.values())
    .map((z) => ({
      zoneCode: z.zoneCode,
      zoneName: z.zoneName,
      tripCount: z.count,
      avgProfit: Math.round(z.profit / z.count),
      avgProfitPerLiter: z.fuel > 0 ? Math.round(z.profit / z.fuel) : 0,
    }))
    .sort((a, b) => b.avgProfit - a.avgProfit);

  const topFishEntry = Array.from(fishMap.values())
    .map((f) => ({
      name: f.name,
      avgProfit: Math.round(f.profit / f.count),
      tripCount: f.count,
    }))
    .sort((a, b) => b.avgProfit - a.avgProfit)[0];

  const departureSlots: TripInsightTimeSlotSummary[] = Array.from(
    slotMap.values(),
  )
    .map((s) => ({
      label: s.label,
      range: s.range,
      tripCount: s.count,
      avgProfit: Math.round(s.profit / s.count),
      avgProfitPerHour: s.hours > 0 ? Math.round(s.profit / s.hours) : 0,
    }))
    .sort((a, b) => b.avgProfitPerHour - a.avgProfitPerHour);

  return {
    tripCount: count,
    totalProfit: Math.round(totalProfit),
    avgProfit: Math.round(totalProfit / count),
    avgFuelLiters: Math.round(totalFuel / count),
    avgIceKg: Math.round(totalIce / count),
    avgDistanceKm: Math.round(totalDistance / count),
    avgDurationHours: Number((totalHours / count).toFixed(1)),
    avgProfitPerLiter: totalFuel > 0 ? Math.round(totalProfit / totalFuel) : 0,
    avgProfitPerHour: totalHours > 0 ? Math.round(totalProfit / totalHours) : 0,
    earliestDeparture:
      depMinutes.length > 0 ? formatMinutesToHm(Math.min(...depMinutes)) : "-",
    latestDeparture:
      depMinutes.length > 0 ? formatMinutesToHm(Math.max(...depMinutes)) : "-",
    avgReturnTime:
      retMinutes.length > 0
        ? formatMinutesToHm(
            retMinutes.reduce((sum, m) => sum + m, 0) / retMinutes.length,
          )
        : "-",
    topFish: topFishEntry ?? null,
    zones,
    departureSlots,
  };
}

function buildFallbackItems(
  context: TripInsightContextModel,
): TripInsightItemDto[] {
  const { mode, targetTrip, previousBaseline, overallBaseline } = context;

  if (overallBaseline.tripCount === 0) {
    return [
      {
        severity: "warning",
        headline: "Belum ada riwayat perjalanan yang selesai.",
        detail: "Selesaikan pelayaran pertama untuk melihat perbandingan profit dan waktu efektif.",
      },
      {
        severity: "positive",
        headline: "Mulai catat hasil melaut secara rutin.",
        detail: "Minimal 2 perjalanan sudah cukup untuk membandingkan zona, solar, dan jam berangkat.",
      },
    ];
  }

  const bestZone = overallBaseline.zones[0] ?? null;
  const weakestZone =
    overallBaseline.zones.length > 1
      ? overallBaseline.zones[overallBaseline.zones.length - 1]
      : null;
  const bestSlot = overallBaseline.departureSlots[0] ?? null;

  if (mode === "SINGLE_TRIP" && targetTrip) {
    const compareBase =
      previousBaseline.tripCount > 0 ? previousBaseline : overallBaseline;
    const diffPct =
      compareBase.avgProfit > 0
        ? Math.round(
            ((targetTrip.profit - compareBase.avgProfit) /
              compareBase.avgProfit) *
              100,
          )
        : 0;
    const fuelDiff =
      targetTrip.profitPerLiter - compareBase.avgProfitPerLiter;

    return [
      {
        severity:
          diffPct >= 5 ? "positive" : diffPct <= -5 ? "negative" : "warning",
        headline:
          diffPct >= 0
            ? `Untung bersih naik ${diffPct}% dibanding riwayat lainnya.`
            : `Untung bersih turun ${Math.abs(diffPct)}% dibanding riwayat lainnya.`,
        detail: `${targetTrip.tripCode} meraih ${formatRupiah(targetTrip.profit)} vs rata-rata ${formatRupiah(compareBase.avgProfit)}.`,
      },
      {
        severity: fuelDiff >= 0 ? "positive" : "warning",
        headline:
          fuelDiff >= 0
            ? `Efisiensi solar lebih hemat di ${targetTrip.zoneCode}.`
            : `Efisiensi solar di ${targetTrip.zoneCode} masih bisa ditekan.`,
        detail: `${formatRupiah(targetTrip.profitPerLiter)}/L vs rata-rata sebelumnya ${formatRupiah(compareBase.avgProfitPerLiter)}/L.`,
      },
      {
        severity: "positive",
        headline: bestSlot
          ? `Waktu berangkat paling efektif ada di ${bestSlot.label}.`
          : `Jam berangkat ${targetTrip.departureTime} WIB tercatat stabil.`,
        detail: bestSlot
          ? `Rata-rata ${formatRupiah(bestSlot.avgProfitPerHour)}/jam dibanding perjalanan ini ${formatRupiah(targetTrip.profitPerHour)}/jam.`
          : `Durasi melaut ${targetTrip.durationLabel} dengan ${targetTrip.iceKg} kg es batu.`,
      },
    ];
  }

  const compareBase =
    previousBaseline.tripCount > 0 ? previousBaseline : overallBaseline;
  const latestDiffPct =
    targetTrip && compareBase.avgProfit > 0
      ? Math.round(
          ((targetTrip.profit - compareBase.avgProfit) / compareBase.avgProfit) *
            100,
        )
      : 0;

  return [
    {
      severity:
        latestDiffPct >= 5
          ? "positive"
          : latestDiffPct <= -5
            ? "negative"
            : "warning",
      headline:
        targetTrip && previousBaseline.tripCount > 0
          ? `Hasil terbaru ${latestDiffPct >= 0 ? "naik" : "turun"} ${Math.abs(latestDiffPct)}% dibanding sebelumnya.`
          : `Rata-rata untung bersih di ${formatRupiah(overallBaseline.avgProfit)}/perjalanan.`,
      detail:
        targetTrip && previousBaseline.tripCount > 0
          ? `Perjalanan ${targetTrip.tripCode}: ${formatRupiah(targetTrip.profit)} dibanding rata-rata sebelumnya ${formatRupiah(previousBaseline.avgProfit)}.`
          : `Total ${overallBaseline.tripCount} perjalanan dengan rata-rata ${overallBaseline.avgFuelLiters} L solar.`,
    },
    {
      severity: weakestZone ? "warning" : "positive",
      headline: weakestZone
        ? `Performa ${weakestZone.zoneCode} tertinggal dari zona terbaik.`
        : `Rata-rata efisiensi solar stabil di ${formatRupiah(overallBaseline.avgProfitPerLiter)}/L.`,
      detail:
        weakestZone && bestZone
          ? `${weakestZone.zoneCode} ${formatRupiah(weakestZone.avgProfit)}/perjalanan dibanding ${bestZone.zoneCode} ${formatRupiah(bestZone.avgProfit)}/perjalanan.`
          : `Acuan rata-rata bekal: ${overallBaseline.avgFuelLiters} L solar & ${overallBaseline.avgIceKg} kg es.`,
    },
    {
      severity: "positive",
      headline: bestZone
        ? `${bestZone.zoneCode}${overallBaseline.topFish ? ` & ${overallBaseline.topFish.name}` : ""} paling konsisten cuan.`
        : `Waktu berangkat paling efektif sudah terpetakan.`,
      detail: bestSlot
        ? `Berangkat ${bestSlot.label} (${bestSlot.range}) rata-rata ${formatRupiah(bestSlot.avgProfitPerHour)}/jam.`
        : `Rata-rata kembali ke dermaga sekitar ${overallBaseline.avgReturnTime} WIB.`,
    },
  ];
}

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

export class TripInsightsService implements TripInsightsModuleContract {
  private readonly openRouterApiKey: string;
  private readonly modelName: string;
  private readonly siteUrl: string;

  constructor(
    private readonly repository: TripInsightsRepository,
    private readonly tripModule: TripModuleContract,
  ) {
    this.openRouterApiKey = process.env.OPENROUTER_API_KEY?.trim() || "";
    this.modelName =
      process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
    this.siteUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  }

  async getInsights(
    userEmail: string,
    query: GetTripInsightQueryInput,
  ): Promise<TripInsightResponseDto> {
    const actor = await this.tripModule.resolveActorByEmail(userEmail);
    if (!actor) {
      throw new TripInsightsModuleError(
        404,
        "USER_NOT_FOUND",
        "Pengguna tidak ditemukan.",
      );
    }

    const listResponse = await this.tripModule.listTrips(userEmail, {
      range: "all",
      page: 1,
      pageSize: 50,
    });
    const allTrips = listResponse.items;

    const mode = query.tripId ? "SINGLE_TRIP" : "OVERALL";
    let targetItem: TripListItemDto | null = null;
    let previousItems: TripListItemDto[] = [];

    if (mode === "SINGLE_TRIP" && query.tripId) {
      targetItem = allTrips.find((t) => t.tripId === query.tripId) ?? null;
      if (!targetItem) {
        throw new TripInsightsModuleError(
          404,
          "TRIP_NOT_FOUND",
          "Riwayat perjalanan tidak ditemukan.",
        );
      }
      previousItems = allTrips.filter((t) => t.tripId !== query.tripId);
    } else {
      targetItem = allTrips[0] ?? null;
      previousItems = allTrips.slice(1);
    }

    const context: TripInsightContextModel = {
      mode,
      totalCompletedOrPastTrips: allTrips.length,
      targetTrip: targetItem ? toTargetSummary(targetItem) : null,
      previousBaseline: buildBaseline(previousItems),
      overallBaseline: buildBaseline(allTrips),
    };

    const contextHash = createHash("sha256")
      .update(
        JSON.stringify({
          mode,
          tripId: targetItem?.tripId ?? null,
          signature: allTrips.map((t) => ({
            id: t.tripId,
            status: t.status,
            profit: resolveProfit(t),
            fuel: t.fuelLiters,
            zone: t.targetZoneCode,
          })),
        }),
      )
      .digest("hex");

    const cacheTripId = mode === "SINGLE_TRIP" ? (targetItem?.tripId ?? null) : null;

    if (!query.refresh) {
      try {
        const cached = await this.repository.findLatestByScope(
          actor.userId,
          mode,
          cacheTripId,
          contextHash,
        );
        if (cached) {
          return {
            mode,
            tripId: cacheTripId,
            tripCode: mode === "SINGLE_TRIP" ? (targetItem?.tripCode ?? null) : null,
            source: "CACHE",
            modelName: cached.modelName,
            generatedAt: cached.generatedAt.toISOString(),
            items: cached.itemsJson,
          };
        }
      } catch (err) {
        console.warn("[trip-insights] Cache read skipped:", err);
      }
    }

    let items: TripInsightItemDto[] = [];
    let source: "LLM" | "FALLBACK" = "FALLBACK";
    let usedModel: string | null = null;

    if (this.openRouterApiKey && allTrips.length > 0) {
      try {
        const llmItems = await this.callOpenRouter(context);
        items = llmItems;
        source = "LLM";
        usedModel = this.modelName;
      } catch (err) {
        console.warn("[trip-insights] LLM fallback:", err);
      }
    }

    if (items.length === 0) {
      items = buildFallbackItems(context);
      source = "FALLBACK";
      usedModel = null;
    }

    try {
      const saved = await this.repository.saveInsight({
        userId: actor.userId,
        scope: mode,
        tripId: cacheTripId,
        contextHash,
        itemsJson: items,
        source,
        modelName: usedModel,
      });

      return {
        mode,
        tripId: cacheTripId,
        tripCode: mode === "SINGLE_TRIP" ? (targetItem?.tripCode ?? null) : null,
        source,
        modelName: saved.modelName,
        generatedAt: saved.generatedAt.toISOString(),
        items: saved.itemsJson,
      };
    } catch (err) {
      console.warn("[trip-insights] Cache save skipped:", err);
      return {
        mode,
        tripId: cacheTripId,
        tripCode: mode === "SINGLE_TRIP" ? (targetItem?.tripCode ?? null) : null,
        source,
        modelName: usedModel,
        generatedAt: new Date().toISOString(),
        items,
      };
    }
  }

  private async callOpenRouter(
    context: TripInsightContextModel,
  ): Promise<TripInsightItemDto[]> {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.openRouterApiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": this.siteUrl,
          "X-Title": "JalaNusa Trip Insights",
        },
        body: JSON.stringify({
          model: this.modelName,
          stream: false,
          temperature: 0.25,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildInsightSystemPrompt() },
            { role: "user", content: buildInsightUserPrompt(context) },
          ],
        }),
        signal: AbortSignal.timeout(60_000),
      },
    );

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(
        `OpenRouter API error (${response.status}): ${errBody.slice(0, 200)}`,
      );
    }

    const data = (await response.json()) as OpenRouterResponse;
    const rawContent = data.choices?.[0]?.message?.content ?? "";
    const parsedJson = JSON.parse(extractJsonObject(rawContent)) as unknown;
    const validated = llmInsightPayloadSchema.parse(parsedJson);
    return validated.items;
  }
}
