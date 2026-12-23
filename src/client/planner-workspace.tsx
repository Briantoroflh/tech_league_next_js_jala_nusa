"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudLightning,
  Copy,
  Edit3,
  Fish,
  Fuel,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Send,
  Snowflake,
  Sparkles,
  Waves,
  Wind,
  XCircle,
} from "lucide-react";
import { CartoonZoneMap } from "@/client/components/map/cartoon-zone-map";
import {
  DEMO_PORT,
  demoZones,
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";
import {
  approveAndStartTrip,
  buildWhatsappSummary,
  evaluateZoneWithVessel,
  useJalaNusaState,
} from "@/client/lib/jalanusa-store";
import {
  applyMarketDataToZone,
  fetchMarketPrices,
  getZoneCalibrationFactor,
  triggerMarketSync,
  type MarketPricesPayload,
} from "@/client/lib/market-api";
import {
  approveTripPlan,
  deletePendingPlan,
  fetchPendingPlans,
  requestTripPlan,
  type ApproveTripPayload,
  type PendingPlanItem,
  type PlanTripPayload,
} from "@/client/lib/agent-orchestrator-api";
import {
  fetchTripsList,
  type TripListItem,
} from "@/client/lib/trips-api";
import {
  PlannerActiveTripDetailView,
  PlannerCardListView,
} from "@/client/planner-overview-views";
import {
  applyDatabaseZoneToDemoZone,
  computePortRelativeZoneLatLng,
  fetchZones,
  getKnownPortSeaBearing,
  type ZonesListPayload,
} from "@/client/lib/zones-api";
import {
  applyWeatherToEvaluation,
  fetchZonesWeather,
  findMatchingZoneWeather,
  type ZonesWeatherPayload,
} from "@/client/lib/weather-api";
import {
  calculateTripProfit,
  findMatchingTripZoneEvaluation,
  mapSafetyStatusToWaveStatus,
  type TripCalculatePayload,
} from "@/client/lib/trip-planner-api";
import { useVesselSession } from "@/client/vessel-session-provider";
import { SearchableSelect } from "@/client/components/ui/searchable-select";

const DURATION_OPTIONS = [6, 8, 10, 12] as const;

const WAVE_BADGE: Record<WaveStatus, { label: string; cls: string }> = {
  aman: { label: "Aman", cls: "bg-safe-50 text-safe-700" },
  waspada: { label: "Waspada", cls: "bg-warn-50 text-amber-800" },
  bahaya: { label: "Bahaya", cls: "bg-danger-50 text-danger-500" },
};

function getCurrentJakartaTimeHHMM(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = parts.find((p) => p.type === "hour")?.value ?? "00";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  return `${hour === "24" ? "00" : hour}:${minute}`;
}

function getTodayJakartaLabel(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function parseTimeToMinutes(hhmm: string): number {
  const [hh, mm] = hhmm.split(":").map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return 0;
  return hh * 60 + mm;
}

function computeReturnEta(departure: string, durationHours: number): string {
  const startMin = parseTimeToMinutes(departure);
  const totalMin =
    ((startMin + Math.round(durationHours * 60)) % (24 * 60) + 24 * 60) %
    (24 * 60);
  const rH = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const rM = String(totalMin % 60).padStart(2, "0");
  return `${rH}:${rM}`;
}

function computeDurationHours(startHHMM: string, endHHMM: string): number {
  const startMin = parseTimeToMinutes(startHHMM);
  const endMin = parseTimeToMinutes(endHHMM);
  let diffMin = endMin - startMin;
  if (diffMin <= 0) {
    diffMin += 24 * 60;
  }
  return Number((diffMin / 60).toFixed(1));
}

export function PlannerWorkspace() {
  const state = useJalaNusaState();
  const {
    activeRole,
    activeVessel,
    vessels,
    isLoading: isLoadingVessels,
    selectActiveVessel,
  } = useVesselSession();
  const vesselOptions = vessels.map((vessel) => ({
    value: vessel.vesselId,
    label: `${vessel.vesselName} — ${vessel.homePort.portName}`,
  }));
  const isPetugas = activeRole === "PETUGAS_DERMAGA";

  // View State Halaman /perencana:
  // "list" (awal: card list berjalan & menunggu izin), "active-detail", atau "planner"
  const [viewMode, setViewMode] = useState<
    "list" | "active-detail" | "planner"
  >("list");
  const [activeTripsList, setActiveTripsList] = useState<TripListItem[]>([]);
  const [pendingPlansList, setPendingPlansList] = useState<PendingPlanItem[]>(
    [],
  );
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(
    null,
  );
  const [selectedActiveTrip, setSelectedActiveTrip] =
    useState<TripListItem | null>(null);

  const fetchOverviewData = async () => {
    const [overdueRes, inProgressRes, approvedRes, pendingRes] =
      await Promise.all([
        fetchTripsList({ status: "OVERDUE", pageSize: 20 }),
        fetchTripsList({ status: "IN_PROGRESS", pageSize: 20 }),
        fetchTripsList({ status: "APPROVED", pageSize: 20 }),
        fetchPendingPlans(),
      ]);

    const mergedMap = new Map<number, TripListItem>();
    for (const item of [
      ...overdueRes.items,
      ...inProgressRes.items,
      ...approvedRes.items,
    ]) {
      if (!mergedMap.has(item.tripId)) {
        mergedMap.set(item.tripId, item);
      }
    }
    return {
      activeTrips: Array.from(mergedMap.values()),
      pendingPlans: pendingRes,
    };
  };

  const loadOverviewList = async () => {
    setIsLoadingOverview(true);
    setOverviewError(null);
    try {
      const { activeTrips, pendingPlans } = await fetchOverviewData();
      setActiveTripsList(activeTrips);
      setPendingPlansList(pendingPlans);
    } catch (err) {
      setOverviewError(
        err instanceof Error
          ? err.message
          : "Gagal memuat daftar perencanaan melaut.",
      );
    } finally {
      setIsLoadingOverview(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchOverviewData()
      .then(({ activeTrips, pendingPlans }) => {
        if (!active) return;
        setActiveTripsList(activeTrips);
        setPendingPlansList(pendingPlans);
        setOverviewError(null);
      })
      .catch((err) => {
        if (!active) return;
        setOverviewError(
          err instanceof Error
            ? err.message
            : "Gagal memuat daftar perencanaan melaut.",
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoadingOverview(false);
      });

    return () => {
      active = false;
    };
  }, [activeRole]);

  // Langkah 1: Input Modal
  const [fuelLiters, setFuelLiters] = useState(40);
  const [iceKg, setIceKg] = useState(50);
  const [departure, setDeparture] = useState<string>("04:30");
  const [todayLabel, setTodayLabel] = useState<string>("Hari ini");
  const [durationHours, setDurationHours] = useState<number>(8);
  const [isCustomTime, setIsCustomTime] = useState(false);
  const [stormMode, setStormMode] = useState(false);

  useEffect(() => {
    const now = new Date();
    setDeparture(getCurrentJakartaTimeHHMM(now));
    setTodayLabel(`Hari ini · ${getTodayJakartaLabel(now)}`);
  }, []);

  // Status Agentic AI (0: Input, 1..3: Menganalisis, 4: Hasil & HITL, 5: Disetujui)
  const [agentPhase, setAgentPhase] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [selectedZoneId, setSelectedZoneId] = useState<DemoZone["id"]>("B");
  const [showTelegramPreview, setShowTelegramPreview] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [planResult, setPlanResult] = useState<PlanTripPayload | null>(null);
  const [approvedResult, setApprovedResult] =
    useState<ApproveTripPayload | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [marketData, setMarketData] = useState<MarketPricesPayload | null>(null);
  const [zonesData, setZonesData] = useState<ZonesListPayload | null>(null);
  const [weatherData, setWeatherData] = useState<ZonesWeatherPayload | null>(null);
  const [tripCalcData, setTripCalcData] = useState<TripCalculatePayload | null>(null);

  useEffect(() => {
    let activeReq = true;
    fetchMarketPrices()
      .then((payload) => {
        if (!activeReq || !payload) return;
        setMarketData(payload);
      })
      .catch(() => {
        // Fallback aman ke nilai default demoZones jika API belum siap
      });
    return () => {
      activeReq = false;
    };
  }, []);

  const returnEta = computeReturnEta(departure, durationHours);

  const activeVesselId = activeVessel?.vesselId;
  const activePortId = activeVessel?.homePort?.portId;

  useEffect(() => {
    if (!activeVesselId) {
      return;
    }

    const controller = new AbortController();

    const timerId = setTimeout(() => {
      calculateTripProfit(
        {
          vesselId: activeVesselId,
          fuelLiters,
          iceKg,
          departureTime: departure,
          durationHours,
          simulateStorm: stormMode,
        },
        controller.signal,
      )
        .then((payload) => {
          if (controller.signal.aborted || !payload) return;
          setTripCalcData(payload);
        })
        .catch(() => {
          // Fallback aman ke kalkulasi lokal bila API sementara gagal
        });
    }, 280);

    return () => {
      clearTimeout(timerId);
      controller.abort();
    };
  }, [
    activeVesselId,
    fuelLiters,
    iceKg,
    departure,
    durationHours,
    stormMode,
  ]);

  useEffect(() => {
    if (isLoadingVessels) return;
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const loadZones = async () => {
      try {
        const payload = await fetchZones({ portId: activePortId });
        if (cancelled || !payload) return;
        setZonesData(payload);

        const nextMs = new Date(payload.nextRotationAt).getTime() - Date.now();
        const delayMs = Number.isFinite(nextMs)
          ? Math.max(5_000, Math.min(nextMs + 500, 10 * 60 * 1000))
          : 10 * 60 * 1000;

        timerId = setTimeout(() => {
          void loadZones();
        }, delayMs);
      } catch {
        // Fallback aman ke demoZones bila API zona belum tersedia
        timerId = setTimeout(() => {
          void loadZones();
        }, 60_000);
      }
    };

    void loadZones();

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [activePortId, isLoadingVessels]);

  useEffect(() => {
    let activeReq = true;
    fetchZonesWeather({ simulateStorm: stormMode })
      .then((payload) => {
        if (!activeReq || !payload) return;
        setWeatherData(payload);
      })
      .catch(() => {
        // Fallback aman ke evaluasi default jika API cuaca belum siap
      });
    return () => {
      activeReq = false;
    };
  }, [stormMode]);

  const activePort =
    activeVessel?.homePort &&
    Number.isFinite(Number(activeVessel.homePort.latitude)) &&
    Number.isFinite(Number(activeVessel.homePort.longitude))
      ? {
          name: activeVessel.homePort.portName,
          latLng: [
            Number(activeVessel.homePort.latitude),
            Number(activeVessel.homePort.longitude),
          ] as [number, number],
        }
      : DEMO_PORT;

  const resolvedSeaBearing =
    getKnownPortSeaBearing(activePort.name) ??
    (zonesData &&
    zonesData.portId === activePortId &&
    typeof zonesData.seaBearingDeg === "number" &&
    Number.isFinite(zonesData.seaBearingDeg)
      ? zonesData.seaBearingDeg
      : null);

  const serverCalcMatchesVessel =
    tripCalcData !== null && tripCalcData.vesselId === activeVesselId;

  const evaluations = demoZones.map((baseZone, idx) => {
    let zone: DemoZone;
    if (zonesData && zonesData.zones.length > 0) {
      const hasSeaBearing =
        zonesData.portId === activePortId &&
        typeof zonesData.seaBearingDeg === "number" &&
        Number.isFinite(zonesData.seaBearingDeg);
      zone = applyDatabaseZoneToDemoZone(
        baseZone,
        idx,
        zonesData.zones,
        activePort,
        hasSeaBearing,
      );
    } else {
      const shiftedZone: DemoZone = {
        ...baseZone,
        latLng: computePortRelativeZoneLatLng(
          activePort.latLng,
          activePort.name,
          idx,
          baseZone.distanceKm,
        ),
      };
      zone = marketData
        ? applyMarketDataToZone(shiftedZone, idx, marketData.commodities)
        : shiftedZone;
    }

    const cal = marketData
      ? getZoneCalibrationFactor(baseZone.id, marketData.calibrations)
      : 1.0;
    const baseResult = evaluateZoneWithVessel(
      zone,
      fuelLiters,
      iceKg,
      stormMode,
      state.vessel,
      cal,
    );
    const zoneWeather = findMatchingZoneWeather(
      baseZone,
      idx,
      weatherData?.zones,
    );
    const localResult = applyWeatherToEvaluation(baseResult, zoneWeather);

    const serverEval =
      serverCalcMatchesVessel && tripCalcData
        ? findMatchingTripZoneEvaluation(baseZone.code, idx, tripCalcData.zones)
        : null;

    if (serverEval && tripCalcData) {
      return {
        zone: {
          ...zone,
          distanceKm: serverEval.distanceKm,
          fish: serverEval.targets.length > 0 ? serverEval.targets : zone.fish,
          tpiPricePerKg: serverEval.tpiPricePerKg,
          baseCatchKg: serverEval.baseCatchKg,
        },
        result: {
          reachable: serverEval.reachable,
          requiredFuelLiters: serverEval.requiredFuelLiters,
          maxRadiusKm: tripCalcData.maxRadiusKm,
          waveM: serverEval.waveHeightM,
          windKnot: serverEval.windSpeedKnots,
          waveStatus: mapSafetyStatusToWaveStatus(serverEval.safetyStatus),
          catchKg: serverEval.catchKg,
          grossIncome: serverEval.grossIncome,
          fuelCost: serverEval.fuelCost,
          iceCost: serverEval.iceCost,
          netProfit: serverEval.netProfit,
          blockedByDanger: serverEval.blockedByDanger,
          calibrationPct: serverEval.calibrationPct,
        },
      };
    }

    return {
      zone,
      result: {
        ...localResult,
        requiredFuelLiters: Math.ceil(
          zone.distanceKm *
            2 *
            Math.max(
              0.25,
              activeVessel?.fuelConsumptionLPerKm ??
                state.vessel.fuelConsumptionLPerKm,
            ),
        ),
      },
    };
  });

  const picked = evaluations.find((e) => e.zone.id === selectedZoneId) ?? evaluations[1];
  const recommended =
    evaluations
      .filter((e) => e.result.reachable && !e.result.blockedByDanger)
      .sort((a, b) => b.result.netProfit - a.result.netProfit)[0] ?? evaluations[0];

  const active =
    picked.result.blockedByDanger || !picked.result.reachable ? recommended : picked;

  // Hapus setTimeout tiruan — fase dikendalikan oleh requestTripPlan() nyata
  useEffect(() => {
    // intentionally empty; progress updates happen in handleAskAi
  }, [agentPhase]);

  const handleAskAi = async () => {
    setShowTelegramPreview(false);
    setActionError(null);
    setApprovedResult(null);
    setPlanResult(null);
    setAgentPhase(1);

    if (activeVesselId) {
      const phaseTimer2 = setTimeout(() => {
        setAgentPhase((prev) => (prev === 1 ? 2 : prev));
      }, 450);
      const phaseTimer3 = setTimeout(() => {
        setAgentPhase((prev) => (prev === 2 ? 3 : prev));
      }, 950);

      try {
        const result = await requestTripPlan({
          vesselId: activeVesselId,
          fuelLiters,
          iceKg,
          departureTime: departure,
          durationHours,
          simulateStorm: stormMode,
        });
        clearTimeout(phaseTimer2);
        clearTimeout(phaseTimer3);
        setPlanResult(result);
        const recZone = result.zones.find(
          (z) => z.zoneId === result.recommendedZoneId,
        );
        if (recZone) {
          const match = recZone.zoneCode
            .toUpperCase()
            .trim()
            .match(/([ABC])$/);
          if (match?.[1] === "A" || match?.[1] === "B" || match?.[1] === "C") {
            setSelectedZoneId(match[1]);
          }
        }
        setTripCalcData({
          vesselId: result.vesselId,
          vesselName: result.vesselName,
          homePortName: result.homePortName,
          homePortLat: activePort.latLng[0],
          homePortLng: activePort.latLng[1],
          fuelLiters,
          iceKg,
          fuelPricePerLiter: 10000,
          icePricePerKg: 1400,
          departureTime: result.departureTime,
          durationHours: result.durationHours,
          returnEta: result.returnEta,
          maxRadiusKm: result.maxRadiusKm,
          simulateStorm: result.simulateStorm,
          recommendedZoneId: result.recommendedZoneId,
          zones: result.zones,
          cached: false,
          calculatedAt: new Date().toISOString(),
        });
        setAgentPhase(4);
        return;
      } catch (err) {
        clearTimeout(phaseTimer2);
        clearTimeout(phaseTimer3);
        setActionError(
          err instanceof Error
            ? err.message
            : "Gagal menjalankan ADK Agent Orchestrator.",
        );
      }
    }

    // Fallback mulus ke API modul terpisah / simulasi lokal bila belum login atau gagal sementara
    void (async () => {
      try {
        await triggerMarketSync(undefined, false);
        const refreshed = await fetchMarketPrices();
        if (refreshed) {
          setMarketData(refreshed);
        }
      } catch {
        // Tetap berjalan menggunakan data terakhir / fallback jika sync gagal
      }
    })();

    try {
      const weatherPayload = await fetchZonesWeather({
        simulateStorm: stormMode,
        refresh: true,
      });
      if (weatherPayload) {
        setWeatherData(weatherPayload);
      }
    } catch {
      // Fallback mulus menggunakan dataset sintetis sesuai checklist uji kelayakan
    }
    setSelectedZoneId(recommended.zone.id);
    setAgentPhase(4);
  };

  const handleBackToInput = () => {
    setShowTelegramPreview(false);
    setActionError(null);
    setPlanResult(null);
    setApprovedResult(null);
    setAgentPhase(0);
  };

  const handleApprovePlan = async () => {
    if (isApproving) return;
    setActionError(null);

    if (planResult) {
      const selectedDbZone =
        planResult.zones.find(
          (z) =>
            z.zoneCode.toUpperCase().trim().endsWith(selectedZoneId) ||
            z.zoneCode === active.zone.code,
        ) ??
        planResult.zones.find(
          (z) => z.zoneId === planResult.recommendedZoneId,
        ) ??
        planResult.zones[0];

      if (!selectedDbZone) {
        setActionError("Zona tujuan tidak ditemukan pada draft perencanaan.");
        return;
      }

      setIsApproving(true);
      try {
        const approved = await approveTripPlan({
          sessionId: planResult.sessionId,
          selectedZoneId: selectedDbZone.zoneId,
          idempotencyKey: `approve-${planResult.sessionId}`,
        });
        setApprovedResult(approved);
        approveAndStartTrip({
          zone: active.zone,
          fuelLiters,
          iceKg,
          departureTime: `${departure} WIB`,
          returnEta: `${returnEta} WIB`,
          durationHours,
          waveM: active.result.waveM,
          windKnot: active.result.windKnot,
          grossIncome: active.result.grossIncome,
          fuelCost: active.result.fuelCost,
          iceCost: active.result.iceCost,
          netProfit: active.result.netProfit,
        });
        setAgentPhase(5);
      } catch (err) {
        setActionError(
          err instanceof Error
            ? err.message
            : "Gagal menyetujui rencana melaut.",
        );
      } finally {
        setIsApproving(false);
      }
      return;
    }

    approveAndStartTrip({
      zone: active.zone,
      fuelLiters,
      iceKg,
      departureTime: `${departure} WIB`,
      returnEta: `${returnEta} WIB`,
      durationHours,
      waveM: active.result.waveM,
      windKnot: active.result.windKnot,
      grossIncome: active.result.grossIncome,
      fuelCost: active.result.fuelCost,
      iceCost: active.result.iceCost,
      netProfit: active.result.netProfit,
    });
    setAgentPhase(5);
  };

  const handleCopyWa = async () => {
    const text =
      approvedResult?.whatsappSummary ??
      buildWhatsappSummary({
        vesselName: state.vessel.vesselName,
        captainName: state.vessel.captainName,
        zoneCode: active.zone.code,
        zoneName: active.zone.name,
        targets: active.zone.fish,
        waveM: active.result.waveM,
        departureTime: `${departure} WIB`,
        returnEta: `${returnEta} WIB`,
      });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Tetap beri konfirmasi salin jika clipboard API dibatasi browser
    }
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2600);
  };

  const sortedEvaluations = [...evaluations].sort((a, b) => {
    const aDisabled = a.result.blockedByDanger || !a.result.reachable;
    const bDisabled = b.result.blockedByDanger || !b.result.reachable;
    if (aDisabled !== bDisabled) return aDisabled ? 1 : -1;
    return b.result.netProfit - a.result.netProfit;
  });

  const safeZonesCount = evaluations.filter(
    (e) => e.result.reachable && !e.result.blockedByDanger,
  ).length;
  const avoidedZones = evaluations.filter((e) => e.result.blockedByDanger);
  const unreachableZones = evaluations.filter(
    (e) => !e.result.blockedByDanger && !e.result.reachable,
  );

  const aiBriefText =
    planResult?.aiBrief ||
    (() => {
      const safeReachable = evaluations
        .filter((e) => e.result.reachable && !e.result.blockedByDanger)
        .sort((a, b) => b.result.netProfit - a.result.netProfit);
      const otherSafe = safeReachable.filter(
        (e) => e.zone.id !== recommended.zone.id,
      );

      const p1 = `Berdasarkan analisis untuk ${activeVessel?.vesselName ?? state.vessel.vesselName} dari ${activePort.name} dengan modal ${fuelLiters} L solar dan ${iceKg} kg es batu (berangkat ${departure} WIB, estimasi pulang ${returnEta} WIB, radius aman ~${active.result.maxRadiusKm} km), rekomendasi perencanaan zona utama jatuh pada ${recommended.zone.code} (${recommended.zone.name}) yang berjarak ${recommended.zone.distanceKm} km dengan kondisi ombak ${formatWave(recommended.result.waveM)} dan angin ${recommended.result.windKnot} knot (${WAVE_BADGE[recommended.result.waveStatus].label}).`;

      const comparisonParts: string[] = [];
      if (otherSafe.length > 0) {
        comparisonParts.push(
          `Dibandingkan zona layak lainnya, ${otherSafe
            .map(
              (e) =>
                `${e.zone.code} hanya menghasilkan estimasi bersih ${formatRupiah(e.result.netProfit)} dengan ombak ${formatWave(e.result.waveM)}`,
            )
            .join(", sedangkan ")}`,
        );
      }
      if (avoidedZones.length > 0) {
        comparisonParts.push(
          `${avoidedZones
            .map((z) => `${z.zone.code} (${formatWave(z.result.waveM)})`)
            .join(", ")} otomatis dihindari karena melebihi batas ombak aman >1,8 m`,
        );
      }
      if (unreachableZones.length > 0) {
        comparisonParts.push(
          `${unreachableZones.map((z) => z.zone.code).join(", ")} belum terjangkau oleh modal solar saat ini`,
        );
      }

      const p2 = `Zona ini berpotensi menghasilkan tangkapan ${recommended.zone.fish.join(" & ")} sekitar ~${recommended.result.catchKg} kg dengan harga TPI terbaru ${formatRupiah(recommended.zone.tpiPricePerKg)}/kg (nilai kotor ${formatRupiah(recommended.result.grossIncome)}). Setelah dikurangi biaya solar ${formatRupiah(recommended.result.fuelCost)} dan es batu ${formatRupiah(recommended.result.iceCost)}, estimasi untung bersihnya mencapai ${formatRupiah(recommended.result.netProfit)}.${comparisonParts.length > 0 ? ` ${comparisonParts.join(". ")}.` : ""}`;

      const p3 = `Seluruh rekomendasi perencanaan zona di atas masih menunggu persetujuan Anda — jadwal pelayaran belum disimpan dan laporan keberangkatan ke Grup Posko Telegram belum dikirim sampai tombol "Setujui Rencana Melaut" ditekan.`;

      return `${p1}\n\n${p2}\n\n${p3}`;
    })();

  const telegramPreviewText =
    planResult?.telegramPreview ||
    `[LAPORAN KEBERANGKATAN - JALANUSA] ${state.vessel.vesselName} (${state.vessel.captainName}) menuju ${active.zone.code} (${active.zone.name}) — Target: ${active.zone.fish.join(" & ")}. Cuaca: Ombak ${formatWave(active.result.waveM)} (${WAVE_BADGE[active.result.waveStatus].label.toUpperCase()}). Berangkat ${departure} WIB | Estimasi Pulang ${returnEta} WIB.`;

  const analyzingSteps = [
    {
      id: "radius",
      title: "Hitung radius jangkauan BBM",
      detail: `Modal ${fuelLiters} L solar (~${active.result.maxRadiusKm} km)`,
      done: agentPhase > 1,
      active: agentPhase === 1,
    },
    {
      id: "market",
      title: "Auto-Sync harga TPI & musim ikan",
      detail: marketData?.lastSyncedAt
        ? "Data harga pasar terbaru dimuat"
        : "Menarik data harga ikan harian",
      done: agentPhase > 1,
      active: agentPhase === 1,
    },
    {
      id: "weather",
      title: "Cek cuaca & tinggi ombak laut",
      detail: stormMode
        ? "Memfilter simulasi ombak besar"
        : "Menyaring zona aman, waspada, dan bahaya",
      done: agentPhase > 2,
      active: agentPhase === 2,
    },
    {
      id: "profit",
      title: "Hitung untung bersih & peringkat zona",
      detail: "Menyusun opsi terbaik sebelum izin nakhoda",
      done: agentPhase > 3,
      active: agentPhase === 3,
    },
  ];

  const handleOpenCreateNew = () => {
    setShowTelegramPreview(false);
    setActionError(null);
    setPlanResult(null);
    setApprovedResult(null);
    setAgentPhase(0);
    setViewMode("planner");
  };

  const handleOpenActiveTrip = (trip: TripListItem) => {
    setSelectedActiveTrip(trip);
    setViewMode("active-detail");
  };

  const handleOpenPendingPlan = (plan: PendingPlanItem) => {
    setShowTelegramPreview(false);
    setActionError(null);
    setApprovedResult(null);
    setFuelLiters(plan.fuelLiters);
    setIceKg(plan.iceKg);
    setDeparture(plan.departureTime);
    setDurationHours(plan.durationHours);
    setStormMode(plan.simulateStorm);
    setIsCustomTime(true);

    if (vessels.some((v) => v.vesselId === plan.vesselId)) {
      selectActiveVessel(plan.vesselId);
    }

    const hydratedPlan: PlanTripPayload = {
      sessionId: plan.sessionId,
      status: "WAITING_HITL",
      vesselId: plan.vesselId,
      vesselName: plan.vesselName,
      homePortName: plan.homePortName,
      recommendedZoneId: plan.recommendedZoneId,
      departureTime: plan.departureTime,
      durationHours: plan.durationHours,
      returnEta: plan.returnEta,
      maxRadiusKm: plan.maxRadiusKm,
      simulateStorm: plan.simulateStorm,
      zones: plan.zones,
      aiBrief: plan.aiBrief,
      telegramPreview: plan.telegramPreview,
      modelUsed: plan.modelUsed,
      adkExecuted: true,
      traces: [],
    };
    setPlanResult(hydratedPlan);

    const recZone =
      plan.zones.find((z) => z.zoneId === plan.recommendedZoneId) ??
      plan.zones.find((z) => z.reachable && !z.blockedByDanger) ??
      plan.zones[0];
    if (recZone) {
      const match = recZone.zoneCode.toUpperCase().trim().match(/([ABC])$/);
      if (match?.[1] === "A" || match?.[1] === "B" || match?.[1] === "C") {
        setSelectedZoneId(match[1]);
      }
    }

    setTripCalcData({
      vesselId: plan.vesselId,
      vesselName: plan.vesselName,
      homePortName: plan.homePortName,
      homePortLat: activePort.latLng[0],
      homePortLng: activePort.latLng[1],
      fuelLiters: plan.fuelLiters,
      iceKg: plan.iceKg,
      fuelPricePerLiter: 10000,
      icePricePerKg: 1400,
      departureTime: plan.departureTime,
      durationHours: plan.durationHours,
      returnEta: plan.returnEta,
      maxRadiusKm: plan.maxRadiusKm,
      simulateStorm: plan.simulateStorm,
      recommendedZoneId: plan.recommendedZoneId,
      zones: plan.zones,
      cached: false,
      calculatedAt: plan.createdAt,
    });

    setAgentPhase(4);
    setViewMode("planner");
  };

  const handleBackToList = () => {
    setSelectedActiveTrip(null);
    setViewMode("list");
    void loadOverviewList();
  };

  const handleDeletePendingPlan = async (sessionId: string) => {
    setDeletingSessionId(sessionId);
    setOverviewError(null);
    try {
      await deletePendingPlan(sessionId);
      setPendingPlansList((prev) =>
        prev.filter((item) => item.sessionId !== sessionId),
      );
    } catch (err) {
      setOverviewError(
        err instanceof Error
          ? err.message
          : "Gagal menghapus draft rencana menunggu izin.",
      );
    } finally {
      setDeletingSessionId(null);
    }
  };

  if (viewMode === "list") {
    return (
      <PlannerCardListView
        activeTrips={activeTripsList}
        pendingPlans={pendingPlansList}
        isLoading={isLoadingOverview}
        error={overviewError}
        deletingSessionId={deletingSessionId}
        onRefresh={() => void loadOverviewList()}
        onCreateNew={handleOpenCreateNew}
        onOpenActiveTrip={handleOpenActiveTrip}
        onOpenPendingPlan={handleOpenPendingPlan}
        onDeletePendingPlan={(sessionId) =>
          void handleDeletePendingPlan(sessionId)
        }
      />
    );
  }

  if (viewMode === "active-detail" && selectedActiveTrip) {
    return (
      <PlannerActiveTripDetailView
        tripSummary={selectedActiveTrip}
        isPetugas={isPetugas}
        onBack={handleBackToList}
        onCheckedIn={() => void loadOverviewList()}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 sm:py-6 xl:px-8">
      <div className="mb-4">
        <button
          type="button"
          onClick={handleBackToList}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Kembali ke Daftar Rencana
        </button>
      </div>

      {/* Banner Ringkas Peran + Tombol Simulasi Demo Juri */}
      <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 font-bold text-navy-800">
            <Sparkles className="size-3.5" aria-hidden />
            {isPetugas
              ? `Mode Pendampingan Petugas Dermaga (${state.vessel.homePort})`
              : `Mode Nakhoda (${state.vessel.captainName} • ${state.vessel.vesselName})`}
          </span>
          <span className="text-slate-500">
            Atur modal → Tanya AI → Setujui rencana sebelum berangkat.
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setStormMode((v) => !v);
            if (agentPhase >= 4) setAgentPhase(1);
          }}
          aria-pressed={stormMode}
          className={`inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:w-auto ${
            stormMode
              ? "border-danger-500 bg-danger-500 text-white shadow-sm"
              : "border-amber-200 bg-warn-50 text-amber-900 hover:bg-amber-100"
          }`}
        >
          <CloudLightning className="size-4" aria-hidden />
          {stormMode
            ? "Ombak Besar Aktif (Matikan)"
            : "Coba Simulasi Ombak Besar"}
        </button>
      </div>

      {/* Layout Utama Full-Width: Peta di atas Langkah 1 */}
      <div className="w-full space-y-6">
        {/* Peta Cuaca & Zona */}
        <div className="w-full">
          <CartoonZoneMap
            evaluations={agentPhase >= 4 ? evaluations : []}
            activeZoneId={active.zone.id}
            maxRadiusKm={active.result.maxRadiusKm}
            stormMode={stormMode}
            port={activePort}
            seaBearingDeg={resolvedSeaBearing}
            titleBadge={`Peta Global · ${activePort.name}`}
            className="min-h-[380px] w-full sm:min-h-[440px]"
            onSelectZone={(id) => {
              setSelectedZoneId(id);
              if (agentPhase === 5) setAgentPhase(4);
            }}
          />
        </div>

        {/* ==============================================================
            KARTU 3-STATE: INPUT MODAL → ANALISIS AI → HASIL REKOMENDASI
            ============================================================== */}
        <section
          id="langkah-1"
          aria-labelledby="step1-title"
          className="w-full rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
        >
          {agentPhase === 0 ? (
            /* ---------------- STATE A: INPUT MODAL ---------------- */
            <>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                  Langkah 1 · Persiapan Modal
                </p>
                <h1
                  id="step1-title"
                  className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
                >
                  Atur Solar, Es &amp; Jam Berangkat
                </h1>
              </div>

            {/* Panel Pemilihan Kapal (Selalu Tampil, Read-Only dari DB Modul 01) */}
            <div className="mt-4 space-y-3 rounded-2xl border border-navy-100 bg-navy-50/50 p-4">
              <div className="w-full">
                <label
                  htmlFor="planner-vessel-select"
                  className="mb-1.5 block text-xs font-bold text-slate-700"
                >
                  Pilih Kapal
                </label>
                <SearchableSelect<number>
                  id="planner-vessel-select"
                  instanceId="planner-vessel-select"
                  options={vesselOptions}
                  value={activeVessel?.vesselId ?? null}
                  onChange={(vesselId) => {
                    if (vesselId !== null) {
                      selectActiveVessel(vesselId);
                    }
                  }}
                  placeholder={
                    isLoadingVessels
                      ? "Memuat daftar kapal..."
                      : "Pilih kapal yang Anda tangani..."
                  }
                  noOptionsMessage="Belum ada kapal yang terdaftar"
                />
              </div>

              {activeVessel ? (
                <div className="space-y-3">
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="flex min-h-[68px] flex-col justify-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                      <dt className="text-[11px] font-bold text-slate-500">
                        Nama Kapal
                      </dt>
                      <dd className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900">
                        {activeVessel.vesselName}
                      </dd>
                    </div>
                    <div className="flex min-h-[68px] flex-col justify-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                      <dt className="text-[11px] font-bold text-slate-500">
                        Dermaga Asal
                      </dt>
                      <dd className="mt-0.5 text-sm font-extrabold leading-snug text-slate-900">
                        {activeVessel.homePort.portName}
                      </dd>
                    </div>
                  </dl>
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex min-h-[68px] flex-col justify-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                      <dt className="text-[11px] font-bold text-slate-500">
                        Mesin (PK)
                      </dt>
                      <dd className="mt-0.5 whitespace-nowrap text-sm font-extrabold leading-snug text-slate-900">
                        {activeVessel.engineHp} PK
                      </dd>
                    </div>
                    <div className="flex min-h-[68px] flex-col justify-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                      <dt className="text-[11px] font-bold text-slate-500">
                        Konsumsi Solar
                      </dt>
                      <dd className="mt-0.5 whitespace-nowrap text-sm font-extrabold leading-snug text-slate-900">
                        {activeVessel.fuelConsumptionLPerKm} L/km
                      </dd>
                    </div>
                    <div className="flex min-h-[68px] flex-col justify-center rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5">
                      <dt className="text-[11px] font-bold text-slate-500">
                        Kapasitas Boks
                      </dt>
                      <dd className="mt-0.5 whitespace-nowrap text-sm font-extrabold leading-snug text-slate-900">
                        {activeVessel.boxCapacityKg} kg
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-slate-300 bg-white/80 px-3.5 py-3 text-xs font-medium text-slate-500">
                  {isLoadingVessels
                    ? "Memuat informasi kapal dari database..."
                    : "Belum ada kapal terpilih. Tambahkan kapal terlebih dahulu di halaman Profil Kapal."}
                </p>
              )}
            </div>

            {/* Tombol +/- Besar untuk Solar & Es Batu */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <BigStepper
                icon={<Fuel className="size-4 text-navy-700" aria-hidden />}
                label="Solar Kapal"
                value={`${fuelLiters} Liter`}
                detail={`Jangkauan maks ~${active.result.maxRadiusKm} km · ${formatRupiah(active.result.fuelCost)}`}
                canMinus={fuelLiters > 10}
                canPlus={fuelLiters < 100}
                onMinus={() => {
                  setFuelLiters((v) => Math.max(10, v - 10));
                }}
                onPlus={() => {
                  setFuelLiters((v) => Math.min(100, v + 10));
                }}
              />

              <BigStepper
                icon={<Snowflake className="size-4 text-sky-600" aria-hidden />}
                label="Es Batu"
                value={`${iceKg} Kg`}
                detail={`Kapasitas boks ${state.vessel.boxCapacityKg} kg · ${formatRupiah(active.result.iceCost)}`}
                canMinus={iceKg > 25}
                canPlus={iceKg < 150}
                onMinus={() => {
                  setIceKg((v) => Math.max(25, v - 25));
                }}
                onPlus={() => {
                  setIceKg((v) => Math.min(150, v + 25));
                }}
              />
            </div>

            {/* Jam Berangkat & Durasi Melaut */}
            <div className="mt-4 grid grid-cols-1 gap-4">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-slate-700">
                    <Clock className="size-3.5 text-navy-600" aria-hidden />
                    <span>Jam Berangkat – Pulang (WIB)</span>
                  </p>
                  <span className="truncate font-semibold text-navy-700">
                    {todayLabel}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
                  <Time24Select
                    idPrefix="planner-departure-time"
                    label="Jam Berangkat (WIB)"
                    value={departure}
                    onChange={(nextTime) => {
                      setDeparture(nextTime);
                      setIsCustomTime(true);
                    }}
                  />
                  <span className="text-xs font-bold text-slate-400">s/d</span>
                  <Time24Select
                    idPrefix="planner-return-time"
                    label="Jam Pulang (WIB)"
                    value={returnEta}
                    onChange={(nextTime) => {
                      setDurationHours(
                        computeDurationHours(departure, nextTime),
                      );
                      setIsCustomTime(true);
                    }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-700">
                    {isCustomTime ? "Durasi Melaut (Custom)" : "Durasi Melaut"}
                  </span>
                  <span className="font-semibold text-navy-700">
                    Estimasi Pulang {returnEta} WIB
                  </span>
                </div>
                {isCustomTime ? (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-navy-200 bg-white px-3.5 py-2.5">
                    <div>
                      <p className="text-xs font-extrabold text-slate-900">
                        {departure} – {returnEta} WIB ({durationHours.toString().replace(".", ",")} jam)
                      </p>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        Mengikuti jadwal custom yang Anda pilih.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomTime(false);
                        setDeparture(getCurrentJakartaTimeHHMM());
                        setDurationHours(8);
                      }}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy-700 transition hover:bg-navy-100"
                    >
                      Kembali ke Pilihan Otomatis
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {DURATION_OPTIONS.map((hrs) => (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => {
                          setDurationHours(hrs);
                        }}
                        className={`rounded-xl py-2 text-xs font-bold transition ${
                          durationHours === hrs
                            ? "bg-navy-700 text-white shadow-xs"
                            : "border border-slate-200 bg-white text-slate-700 hover:bg-navy-50"
                        }`}
                      >
                        {hrs} Jam
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

              <button
                type="button"
                onClick={handleAskAi}
                className="mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-navy-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-navy-900/15 transition hover:bg-navy-800 active:scale-[0.99] sm:text-base"
              >
                <Bot className="size-5" aria-hidden />
                <span>Tanya AI: Cari Lokasi &amp; Ikan</span>
              </button>
            </>
          ) : agentPhase >= 1 && agentPhase <= 3 ? (
            /* ---------------- STATE B: SEDANG MENGANALISIS ---------------- */
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-navy-50 text-navy-700">
                    <Loader2 className="size-5 animate-spin" aria-hidden />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                      Analisis Agen AI Berjalan
                    </p>
                    <h2
                      id="step1-title"
                      className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl"
                    >
                      Menyiapkan Rekomendasi Zona &amp; Profit...
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleBackToInput}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
                >
                  <XCircle className="size-3.5" aria-hidden />
                  Batalkan
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {analyzingSteps.map((step, idx) => (
                  <div
                    key={step.id}
                    className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                      step.done
                        ? "border-emerald-200 bg-safe-50/70"
                        : step.active
                          ? "border-navy-300 bg-navy-50/60"
                          : "border-slate-200 bg-slate-50/60 opacity-70"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {step.done ? (
                        <CheckCircle2
                          className="size-5 text-safe-700"
                          aria-hidden
                        />
                      ) : step.active ? (
                        <Loader2
                          className="size-5 animate-spin text-navy-700"
                          aria-hidden
                        />
                      ) : (
                        <span className="grid size-5 place-items-center rounded-full border border-slate-300 bg-white text-[10px] font-bold text-slate-500">
                          {idx + 1}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            /* ---------------- STATE C: HASIL REKOMENDASI AI & HITL ---------------- */
            <div className="space-y-5">
              {/* Header */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                  {agentPhase === 5
                    ? "Rencana Disetujui & Terkirim ke Posko"
                    : "Hasil Rekomendasi AI · Menunggu Izin Anda"}
                </p>
                <h2
                  id="step1-title"
                  className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
                >
                  {safeZonesCount > 0
                    ? "Zona Aman & Terjangkau Ditemukan"
                    : "Tidak Ada Zona Aman Saat Ini"}
                </h2>
              </div>

              {/* Summary Chips Parameter Perencanaan */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
                  <Fuel className="size-3.5 text-navy-700" aria-hidden />
                  {fuelLiters} L Solar
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
                  <Snowflake className="size-3.5 text-sky-600" aria-hidden />
                  {iceKg} kg Es
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700">
                  <Clock className="size-3.5 text-navy-600" aria-hidden />
                  {departure}–{returnEta} WIB
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-50 px-3 py-1 font-bold text-safe-700">
                  Jangkauan ~{active.result.maxRadiusKm} km
                </span>
              </div>

              {/* Kotak Penjelasan AI */}
              <div className="flex items-start gap-3 rounded-2xl border border-navy-100 bg-navy-50/60 p-4">
                <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-700 text-white">
                  <Sparkles className="size-4" aria-hidden />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-navy-800">
                    Penjelasan AI
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-slate-700 sm:text-sm">
                    {aiBriefText}
                  </p>
                </div>
              </div>

              {/* Daftar Zona (Sinkron 2 Arah dengan Peta) */}
              <div className="grid gap-3 sm:grid-cols-3">
                {sortedEvaluations.map(({ zone, result }) => {
                  const isRecommended = recommended.zone.id === zone.id;
                  const badge = WAVE_BADGE[result.waveStatus];
                  const disabled = result.blockedByDanger || !result.reachable;

                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => {
                        setSelectedZoneId(zone.id);
                        if (agentPhase === 5) setAgentPhase(4);
                      }}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                        selectedZoneId === zone.id
                          ? disabled
                            ? "border-danger-500/60 bg-danger-50/40 ring-2 ring-danger-500/15"
                            : "border-navy-700 bg-navy-50/50 ring-2 ring-navy-700/20"
                          : disabled
                            ? "border-slate-200 bg-slate-50 opacity-80 hover:border-slate-300"
                            : "border-slate-200 bg-white hover:border-navy-300"
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-slate-900">
                              {zone.code}
                            </span>
                            {isRecommended && !disabled && (
                              <span className="rounded-full bg-navy-700 px-2 py-0.5 text-[10px] font-bold text-white">
                                Rekomendasi
                              </span>
                            )}
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${badge.cls}`}
                          >
                            {formatWave(result.waveM)} {badge.label}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {zone.name} · {zone.distanceKm} km
                        </p>

                        <div className="mt-3 space-y-1 text-xs">
                          <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                            <Fish
                              className="size-3.5 shrink-0 text-navy-500"
                              aria-hidden
                            />
                            <span>{zone.fish.join(" & ")}</span>
                          </p>
                          <p className="flex items-center gap-1.5 text-slate-500">
                            <Wind
                              className="size-3.5 shrink-0 text-slate-400"
                              aria-hidden
                            />
                            <span>
                              ~{result.catchKg} kg ·{" "}
                              {formatRupiah(zone.tpiPricePerKg)}/kg
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                        {result.blockedByDanger ? (
                          <p className="flex items-center gap-1 text-xs font-bold text-danger-500">
                            <AlertTriangle className="size-3.5" aria-hidden />
                            Dihindari AI (&gt;1,8 m)
                          </p>
                        ) : !result.reachable ? (
                          <p className="text-xs font-bold text-amber-700">
                            Solar kurang (perlu {result.requiredFuelLiters} L)
                          </p>
                        ) : (
                          <div className="flex items-baseline justify-between gap-1">
                            <span className="text-[11px] font-medium text-slate-500">
                              Untung bersih
                            </span>
                            <span
                              className={`text-base font-extrabold ${
                                result.netProfit >= 0
                                  ? "text-safe-700"
                                  : "text-danger-500"
                              }`}
                            >
                              {formatRupiah(result.netProfit)}
                            </span>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Detail Lengkap Zona Terpilih */}
              {(() => {
                const detail =
                  evaluations.find((e) => e.zone.id === selectedZoneId) ?? active;
                const dBadge = WAVE_BADGE[detail.result.waveStatus];
                const dDisabled =
                  detail.result.blockedByDanger || !detail.result.reachable;
                const totalCost =
                  detail.result.fuelCost + detail.result.iceCost;
                const marginPct =
                  detail.result.grossIncome > 0
                    ? Math.round(
                        (detail.result.netProfit / detail.result.grossIncome) *
                          100,
                      )
                    : 0;
                const latText = `${Math.abs(detail.zone.latLng[0]).toFixed(4)}° ${detail.zone.latLng[0] < 0 ? "LS" : "LU"}`;
                const lngText = `${Math.abs(detail.zone.latLng[1]).toFixed(4)}° ${detail.zone.latLng[1] < 0 ? "BB" : "BT"}`;

                return (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                          Detail Zona Terpilih
                        </p>
                        <h3 className="mt-0.5 text-base font-extrabold text-slate-900 sm:text-lg">
                          {detail.zone.code} — {detail.zone.name}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${dBadge.cls}`}
                      >
                        <Waves className="size-3.5" aria-hidden />
                        {formatWave(detail.result.waveM)} · {dBadge.label}
                      </span>
                    </div>

                    {dDisabled && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-warn-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                        <AlertTriangle
                          className="mt-0.5 size-4 shrink-0 text-amber-700"
                          aria-hidden
                        />
                        <span>
                          {detail.result.blockedByDanger
                            ? "Zona ini otomatis dihindari AI karena tinggi ombak melebihi batas aman (>1,8 m). Pilih zona aman lain untuk menyetujui rencana."
                            : `Zona ini di luar jangkauan solar Anda saat ini (${fuelLiters} L). Perlu minimal ${detail.result.requiredFuelLiters} L solar untuk perjalanan pergi-pulang.`}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 space-y-4">
                      {/* 1. Target Ikan & Pasar (Per Jenis Ikan + Total Keseluruhan) */}
                      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-800">
                          <Fish className="size-4 text-navy-700" aria-hidden />
                          Target Ikan &amp; Pasar
                        </p>
                        {(() => {
                          const fishList =
                            detail.zone.fish.length > 0
                              ? detail.zone.fish
                              : ["Campuran"];
                          const fishCount = fishList.length;
                          const baseCatchShare = Math.floor(
                            detail.zone.baseCatchKg / fishCount,
                          );
                          const baseCatchRem =
                            detail.zone.baseCatchKg - baseCatchShare * fishCount;
                          const estCatchShare = Math.floor(
                            detail.result.catchKg / fishCount,
                          );
                          const estCatchRem =
                            detail.result.catchKg - estCatchShare * fishCount;

                          const fishBreakdown = fishList.map((fishName, idx) => {
                            const matched = marketData?.commodities.find(
                              (c) =>
                                c.commonName.toLowerCase() ===
                                fishName.toLowerCase(),
                            );
                            const catchKg =
                              estCatchShare + (idx < estCatchRem ? 1 : 0);
                            const baseKg =
                              baseCatchShare + (idx < baseCatchRem ? 1 : 0);
                            const pricePerKg =
                              matched?.pricePerKg ?? detail.zone.tpiPricePerKg;
                            const subtotal = catchKg * pricePerKg;
                            return {
                              fishName,
                              catchKg,
                              baseKg,
                              pricePerKg,
                              subtotal,
                              effectiveDate: matched?.effectiveDate ?? null,
                            };
                          });

                          return (
                            <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                              {/* Detail Per Jenis Ikan */}
                              {fishBreakdown.map((item) => (
                                <div
                                  key={item.fishName}
                                  className="flex flex-col justify-between rounded-lg border border-slate-200/70 bg-slate-50/70 p-2.5 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-navy-900">
                                      {item.fishName}
                                    </span>
                                    <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[10.5px] font-bold text-navy-700">
                                      ~{item.catchKg} kg
                                    </span>
                                  </div>
                                  <dl className="mt-1.5 space-y-1 text-[11.5px]">
                                    <div className="flex justify-between gap-2">
                                      <dt className="text-slate-500">
                                        Basis tangkapan
                                      </dt>
                                      <dd className="font-medium text-slate-700">
                                        {item.baseKg} kg
                                      </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                      <dt className="text-slate-500">
                                        Harga TPI
                                      </dt>
                                      <dd className="font-semibold text-slate-800">
                                        {formatRupiah(item.pricePerKg)}/kg
                                      </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                      <dt className="text-slate-500">
                                        Estimasi nilai
                                      </dt>
                                      <dd className="font-bold text-slate-900">
                                        {formatRupiah(item.subtotal)}
                                      </dd>
                                    </div>
                                  </dl>
                                </div>
                              ))}

                              {/* Total Keseluruhan */}
                              <div className="flex flex-col justify-between rounded-lg border border-navy-100 bg-navy-50/50 p-2.5">
                                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-navy-800">
                                  Total Keseluruhan ({fishList.length} Jenis)
                                </p>
                                <dl className="mt-1.5 space-y-1 text-xs">
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-slate-600">
                                      Total tangkapan
                                    </dt>
                                    <dd className="font-bold text-slate-900">
                                      ~{detail.result.catchKg} kg
                                    </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-slate-600">
                                      Total basis
                                    </dt>
                                    <dd className="font-semibold text-slate-700">
                                      {detail.zone.baseCatchKg} kg
                                    </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-slate-600">
                                      Harga rata-rata
                                    </dt>
                                    <dd className="font-semibold text-slate-800">
                                      {formatRupiah(detail.zone.tpiPricePerKg)}/kg
                                    </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-slate-600">
                                      Kalibrasi aktual
                                    </dt>
                                    <dd className="font-semibold text-navy-700">
                                      {detail.result.calibrationPct > 0
                                        ? `+${detail.result.calibrationPct}%`
                                        : `${detail.result.calibrationPct}%`}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between gap-2 border-t border-navy-200/70 pt-1.5">
                                    <dt className="font-bold text-navy-900">
                                      Total nilai kotor
                                    </dt>
                                    <dd className="font-extrabold text-navy-900">
                                      {formatRupiah(detail.result.grossIncome)}
                                    </dd>
                                  </div>
                                </dl>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* 2. Informasi Geografis & Cuaca Laut */}
                      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-800">
                          <MapPin className="size-4 text-navy-700" aria-hidden />
                          Geografis &amp; Cuaca
                        </p>
                        <dl className="mt-2.5 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Dermaga asal</dt>
                            <dd className="text-right font-semibold text-slate-800">
                              {activePort.name}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Jarak (1 arah / PP)</dt>
                            <dd className="font-bold text-slate-900">
                              {detail.zone.distanceKm} km /{" "}
                              {detail.zone.distanceKm * 2} km
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Koordinat zona</dt>
                            <dd className="font-mono text-[11px] font-semibold text-slate-700">
                              {latText}, {lngText}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Tinggi ombak</dt>
                            <dd className="font-bold text-slate-900">
                              {formatWave(detail.result.waveM)} ({dBadge.label})
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Kecepatan angin</dt>
                            <dd className="font-bold text-slate-900">
                              {detail.result.windKnot} knot
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">Kebutuhan solar PP</dt>
                            <dd className="font-bold text-slate-900">
                              ~{detail.result.requiredFuelLiters} L
                            </dd>
                          </div>
                        </dl>
                      </div>

                      {/* 3. Rincian Perhitungan Profit */}
                      <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                        <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-800">
                          <Calculator
                            className="size-4 text-navy-700"
                            aria-hidden
                          />
                          Rincian Perhitungan Profit
                        </p>
                        <dl className="mt-2.5 space-y-1.5 text-xs">
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">
                              Pendapatan kotor (~{detail.result.catchKg} kg)
                            </dt>
                            <dd className="font-bold text-slate-900">
                              {formatRupiah(detail.result.grossIncome)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">
                              Biaya solar ({fuelLiters} L)
                            </dt>
                            <dd className="font-medium text-slate-700">
                              − {formatRupiah(detail.result.fuelCost)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2">
                            <dt className="text-slate-500">
                              Biaya es batu ({iceKg} kg)
                            </dt>
                            <dd className="font-medium text-slate-700">
                              − {formatRupiah(detail.result.iceCost)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2 border-t border-slate-100 pt-1.5">
                            <dt className="font-semibold text-slate-600">
                              Total biaya modal
                            </dt>
                            <dd className="font-bold text-slate-700">
                              − {formatRupiah(totalCost)}
                            </dd>
                          </div>
                          <div className="flex items-baseline justify-between gap-2 border-t border-dashed border-slate-300 pt-2">
                            <dt className="font-extrabold text-slate-900">
                              Estimasi untung bersih
                            </dt>
                            <dd
                              className={`text-sm font-extrabold ${
                                detail.result.netProfit >= 0
                                  ? "text-safe-700"
                                  : "text-danger-500"
                              }`}
                            >
                              {formatRupiah(detail.result.netProfit)}
                            </dd>
                          </div>
                          <div className="flex justify-between gap-2 text-[11px] text-slate-500">
                            <dt>Margin / Jadwal</dt>
                            <dd className="font-semibold text-slate-600">
                              {marginPct}% · {departure}–{returnEta} WIB
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Pratinjau Telegram Posko (Expandable) */}
              <div className="rounded-2xl border border-slate-200/80 bg-[#f6f9fe]">
                <button
                  type="button"
                  onClick={() => setShowTelegramPreview((v) => !v)}
                  className="flex w-full items-center justify-between gap-2 px-4 py-3 text-xs font-bold text-navy-700"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Send className="size-3.5" aria-hidden />
                    Pratinjau Pesan Grup Posko Telegram
                  </span>
                  {showTelegramPreview ? (
                    <ChevronUp className="size-4" aria-hidden />
                  ) : (
                    <ChevronDown className="size-4" aria-hidden />
                  )}
                </button>
                {showTelegramPreview && (
                  <p className="border-t border-slate-200/70 px-4 py-3 text-xs leading-relaxed text-slate-700">
                    {telegramPreviewText}
                  </p>
                )}
              </div>

              {/* Bar Aksi HITL */}
              {actionError && (
                <div className="flex items-start gap-2 rounded-xl border border-danger-500/30 bg-danger-50 px-3.5 py-2.5 text-xs font-semibold text-danger-500">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{actionError}</span>
                </div>
              )}

              {agentPhase !== 5 ? (
                <div className="space-y-3 border-t border-slate-200/80 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="text-slate-600">
                      Pilihan saat ini:{" "}
                      <strong className="text-slate-900">
                        {active.zone.code} — {active.zone.name}
                      </strong>
                    </span>
                    <span className="font-extrabold text-safe-700">
                      Estimasi Bersih {formatRupiah(active.result.netProfit)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <button
                      type="button"
                      disabled={
                        isApproving ||
                        (evaluations.find((e) => e.zone.id === selectedZoneId)
                          ?.result.blockedByDanger ?? false) ||
                        !(
                          evaluations.find((e) => e.zone.id === selectedZoneId)
                            ?.result.reachable ?? true
                        )
                      }
                      onClick={handleApprovePlan}
                      className="flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#ff6d00] px-5 py-3 text-sm font-bold text-[#0e1636] shadow-md shadow-orange-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                    >
                      {isApproving ? (
                        <Loader2 className="size-5 animate-spin" aria-hidden />
                      ) : (
                        <CheckCircle2 className="size-5" aria-hidden />
                      )}
                      <span>
                        {isApproving
                          ? "Menyimpan & Mengirim ke Posko..."
                          : "Setujui Rencana Melaut"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBackToInput}
                      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                    >
                      <Edit3 className="size-4" aria-hidden />
                      Ubah Modal
                    </button>

                    <button
                      type="button"
                      onClick={handleBackToInput}
                      className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-danger-500/40 hover:bg-danger-50 hover:text-danger-500 sm:text-sm"
                    >
                      <XCircle className="size-4" aria-hidden />
                      Batalkan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 border-t border-slate-200/80 pt-4">
                  <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-safe-50 p-4 text-sm text-safe-700">
                    <CheckCircle2 className="size-5 shrink-0" aria-hidden />
                    <div>
                      <p className="font-extrabold">
                        Rencana tersimpan &amp; laporan masuk Telegram Posko!
                      </p>
                      <p className="text-xs text-emerald-800">
                        Ceklis bekal untuk {active.zone.fish.join(" & ")} sudah dibuat.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <Link
                      href="/pelayaran"
                      className="group flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-navy-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-navy-800 sm:text-base"
                    >
                      <span>Buka Pelayaran Aktif, Ceklis &amp; Check-In</span>
                      <ArrowRight
                        className="size-5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden
                      />
                    </Link>

                    <button
                      type="button"
                      onClick={handleCopyWa}
                      className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm"
                    >
                      {copiedWa ? (
                        <>
                          <Check className="size-4" aria-hidden />
                          <span>Tersalin ke WA!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="size-4" aria-hidden />
                          <span>Salin WA Keluarga</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

const HOUR_24_OPTIONS = Array.from({ length: 24 }, (_, idx) =>
  String(idx).padStart(2, "0"),
);
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, idx) =>
  String(idx).padStart(2, "0"),
);

function Time24Select({
  idPrefix,
  label,
  value,
  onChange,
}: {
  idPrefix: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
}) {
  const [rawHour = "00", rawMinute = "00"] = value.split(":");
  const hour = HOUR_24_OPTIONS.includes(rawHour) ? rawHour : "00";
  const minute = MINUTE_OPTIONS.includes(rawMinute) ? rawMinute : "00";

  return (
    <div
      role="group"
      aria-label={label}
      className="flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-800 transition focus-within:border-navy-500 focus-within:ring-2 focus-within:ring-navy-500/15"
    >
      <label className="sr-only" htmlFor={`${idPrefix}-hour`}>
        {label} - Jam
      </label>
      <select
        id={`${idPrefix}-hour`}
        value={hour}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        className="w-full cursor-pointer bg-transparent text-center font-bold text-slate-800 outline-none"
      >
        {HOUR_24_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <span className="text-slate-400" aria-hidden>
        :
      </span>
      <label className="sr-only" htmlFor={`${idPrefix}-minute`}>
        {label} - Menit
      </label>
      <select
        id={`${idPrefix}-minute`}
        value={minute}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        className="w-full cursor-pointer bg-transparent text-center font-bold text-slate-800 outline-none"
      >
        {MINUTE_OPTIONS.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      <span className="shrink-0 pl-0.5 text-[10.5px] font-semibold text-slate-400">
        WIB
      </span>
    </div>
  );
}

function BigStepper({
  icon,
  label,
  value,
  detail,
  canMinus,
  canPlus,
  onMinus,
  onPlus,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  canMinus: boolean;
  canPlus: boolean;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          {icon}
          {label}
        </span>
        <span className="text-base font-extrabold text-navy-900">{value}</span>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onMinus}
          disabled={!canMinus}
          aria-label={`Kurangi ${label}`}
          className="grid size-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 transition hover:bg-navy-50 hover:text-navy-700 active:scale-95 disabled:opacity-40"
        >
          <Minus className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
        <p className="min-w-0 flex-1 text-center text-xs font-medium leading-snug text-slate-500">
          {detail}
        </p>
        <button
          type="button"
          onClick={onPlus}
          disabled={!canPlus}
          aria-label={`Tambah ${label}`}
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy-700 text-white transition hover:bg-navy-800 active:scale-95 disabled:opacity-40"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}
