"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Waves,
  Wind,
} from "lucide-react";
import { useVesselSession } from "@/client/vessel-session-provider";
import {
  fetchOfficerOverview,
  patchResolveWatchdogAlert,
  postTriggerTripWatchdog,
  postWatchdogScan,
  type OfficerActiveVoyage,
  type OfficerOverviewData,
} from "@/client/lib/officer-dashboard-api";
import {
  postTripCheckin,
  type DashboardSummaryData,
} from "@/client/lib/trips-api";
import { analyzeTideHour, formatMeter } from "@/lib/tide-data";
import type { ZoneSummaryItem } from "./dashboard-stats";
import WeatherMapCard from "./weather-map-card";
import {
  OfficerActionDialog,
  type OfficerDialogAction,
} from "./officer/officer-action-dialog";
import { OfficerActiveVoyagesList } from "./officer/officer-active-voyages-list";
import { OfficerDetailLogsPanel } from "./officer/officer-detail-logs-panel";
import { OfficerHazardPanel } from "./officer/officer-hazard-panel";
import { OfficerKpiGrid } from "./officer/officer-kpi-grid";
import { OfficerOverdueAlertsPanel } from "./officer/officer-overdue-alerts-panel";
import {
  OfficerStatusBanner,
  type OfficerBannerLevel,
} from "./officer/officer-status-banner";
import { OfficerTripDetailDrawer } from "./officer/officer-trip-detail-drawer";

const POLL_INTERVAL_MS = 60_000;

interface AdminPoskoDashboardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: "A" | "B" | "C";
  onSelectZone: (id: "A" | "B" | "C") => void;
  stormMode: boolean;
  isWeatherFallback: boolean;
  isWeatherSimulated: boolean;
  initialSummary: DashboardSummaryData | null;
  tideAnalysis: ReturnType<typeof analyzeTideHour>;
  onOpenTide: () => void;
}

export default function AdminPoskoDashboard({
  evaluations,
  activeZoneId,
  onSelectZone,
  stormMode,
  isWeatherFallback,
  isWeatherSimulated,
  initialSummary,
  tideAnalysis,
  onOpenTide,
}: AdminPoskoDashboardProps) {
  const { activeVessel } = useVesselSession();
  const [overview, setOverview] = useState<OfficerOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const [dialogAction, setDialogAction] = useState<OfficerDialogAction | null>(
    null,
  );
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [triggeringTripId, setTriggeringTripId] = useState<number | null>(null);
  const [detailTripId, setDetailTripId] = useState<number | null>(null);

  const showToast = useCallback((tone: "success" | "error", text: string) => {
    setToast({ tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const loadOverview = useCallback(async (mode: "initial" | "refresh") => {
    if (mode === "initial") setIsLoading(true);
    else setIsRefreshing(true);

    try {
      const data = await fetchOfficerOverview();
      setOverview(data);
      setLoadError(null);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal memuat data dashboard posko.";
      setLoadError(message);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchOfficerOverview()
      .then((data) => {
        if (!active) return;
        setOverview(data);
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat data dashboard posko.",
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadOverview("refresh");
      }
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [loadOverview]);

  const summary = overview?.summary ?? initialSummary;
  const overdueAlerts = useMemo(
    () => overview?.overdueAlerts ?? [],
    [overview?.overdueAlerts],
  );
  const activeVoyages = useMemo(
    () => overview?.activeVoyages ?? [],
    [overview?.activeVoyages],
  );

  const approachingEtaCount = useMemo(
    () =>
      activeVoyages.filter(
        (v) =>
          v.status !== "OVERDUE" &&
          v.overdueMinutes === 0 &&
          v.activeAlertId === null &&
          v.minutesUntilEta <= 60,
      ).length,
    [activeVoyages],
  );

  const overdueCount = Math.max(
    overdueAlerts.length,
    summary?.overdueTrips ?? 0,
  );

  const bannerLevel: OfficerBannerLevel =
    overdueCount > 0
      ? "darurat"
      : approachingEtaCount > 0
        ? "perhatian"
        : "aman";

  const portName =
    activeVessel?.homePort.portName ??
    overview?.fleetReadiness.ports[0] ??
    "Dermaga Pelabuhanratu";

  const activeZoneEval =
    evaluations.find((e) => e.zone.id === activeZoneId) ?? evaluations[0];

  const handleScanWatchdog = async () => {
    setIsScanning(true);
    try {
      const res = await postWatchdogScan();
      await loadOverview("refresh");
      if (res.triggeredCount > 0) {
        showToast(
          "error",
          `Scan Watchdog selesai: ${res.triggeredCount} trip overdue baru terdeteksi.`,
        );
      } else {
        showToast(
          "success",
          `Scan Watchdog selesai (${res.candidatesCount} kandidat dicek, tidak ada alert baru).`,
        );
      }
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal menjalankan scan watchdog.",
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleConfirmArrivalFromVoyage = (voyage: OfficerActiveVoyage) => {
    setActionError(null);
    if (voyage.activeAlertId !== null) {
      const matchingAlert = overdueAlerts.find(
        (a) => a.alertId === voyage.activeAlertId,
      );
      if (matchingAlert) {
        setDialogAction({ type: "verify_alert", alert: matchingAlert });
        return;
      }
    }
    setDialogAction({ type: "checkin_trip", voyage });
  };

  const handleConfirmVerifyAlert = async (alertId: number, notes: string) => {
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await patchResolveWatchdogAlert(alertId, {
        resolutionStatus: "VERIFIED_ARRIVED",
        ...(notes ? { verificationNotes: notes } : {}),
      });
      setDialogAction(null);
      await loadOverview("refresh");
      showToast(
        "success",
        "Kapal berhasil diverifikasi sudah sandar dan tercatat di log audit.",
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Gagal memverifikasi kedatangan kapal.",
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleConfirmEscalateSar = async (alertId: number, notes: string) => {
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await patchResolveWatchdogAlert(alertId, {
        resolutionStatus: "ESCALATED_SAR",
        ...(notes ? { verificationNotes: notes } : {}),
      });
      setDialogAction(null);
      await loadOverview("refresh");
      showToast(
        "error",
        "Alert berhasil dieskalasi ke penanganan SAR (ESCALATED_SAR).",
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal melakukan eskalasi SAR.",
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleConfirmCheckinTrip = async (
    tripId: number,
    actualProfit: number,
  ) => {
    setIsSubmittingAction(true);
    setActionError(null);
    try {
      await postTripCheckin(tripId, actualProfit);
      setDialogAction(null);
      await loadOverview("refresh");
      showToast(
        "success",
        "Konfirmasi sandar (Officer Override) berhasil disimpan ke audit.",
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Gagal mengonfirmasi sandar.",
      );
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleTriggerWatchdog = async (voyage: OfficerActiveVoyage) => {
    setTriggeringTripId(voyage.tripId);
    try {
      await postTriggerTripWatchdog(voyage.tripId, { isSimulated: true });
      await loadOverview("refresh");
      showToast(
        "error",
        `Simulasi watchdog dipicu untuk ${voyage.vesselName}. Alert muncul di Tier 2.`,
      );
    } catch (err) {
      showToast(
        "error",
        err instanceof Error
          ? err.message
          : "Gagal memicu simulasi watchdog.",
      );
    } finally {
      setTriggeringTripId(null);
    }
  };

  const estuaryOk = tideAnalysis.estuaryStatus === "aman";

  return (
    <div className="space-y-5">
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold sm:text-sm ${
            toast.tone === "success"
              ? "border-emerald-200 bg-safe-50 text-safe-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {toast.tone === "success" ? (
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-bold text-red-700"
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void loadOverview("refresh")}
            className="rounded-lg bg-red-700 px-3 py-1 text-xs font-extrabold text-white hover:bg-red-800"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* TIER 0: PERINGATAN DINI GEMPA, TSUNAMI & GELOMBANG EKSTREM */}
      <OfficerHazardPanel
        onViewTripDetail={setDetailTripId}
        onNotify={showToast}
      />

      {/* TIER 1: RINGKASAN EKSEKUTIF */}
      <OfficerStatusBanner
        level={bannerLevel}
        overdueCount={overdueCount}
        approachingEtaCount={approachingEtaCount}
        portName={portName}
        generatedAt={overview?.generatedAt ?? summary?.generatedAt ?? null}
        isRefreshing={isRefreshing}
        isScanning={isScanning}
        onRefresh={() => void loadOverview("refresh")}
        onScanWatchdog={() => void handleScanWatchdog()}
      />

      <OfficerKpiGrid
        summary={summary}
        overdueAlertsCount={overdueAlerts.length}
        isLoading={isLoading}
      />

      {/* TIER 2: PRIORITAS ALERT OVERDUE + SITUASI LAUT & PASANG SURUT */}
      <OfficerOverdueAlertsPanel
        alerts={overdueAlerts}
        isLoading={isLoading}
        onVerifyArrived={(alert) => {
          setActionError(null);
          setDialogAction({ type: "verify_alert", alert });
        }}
        onEscalateSar={(alert) => {
          setActionError(null);
          setDialogAction({ type: "escalate_sar", alert });
        }}
        onViewDetail={setDetailTripId}
      />

      <section
        aria-label="Peta cuaca zona dan kondisi pasang surut muara"
        className="grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(320px,1fr)] xl:items-stretch"
      >
        <WeatherMapCard
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          onSelectZone={onSelectZone}
          stormMode={stormMode}
          isFallback={isWeatherFallback}
          isSimulated={isWeatherSimulated}
        />

        {/* Kartu Cuaca Zona & Pasang Surut Muara */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
          <div className="space-y-4">
            {/* Pasang surut muara */}
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                    <Waves className="size-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      Pasang Surut Muara
                    </h2>
                    <p className="text-xs text-slate-500">
                      Pukul {tideAnalysis.current.timeLabel} · tren{" "}
                      {tideAnalysis.trend}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                    estuaryOk
                      ? "bg-safe-50 text-safe-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {estuaryOk ? "Aman Sandar" : "Waspada Dangkal"}
                </span>
              </div>

              <div className="mt-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="text-2xl font-extrabold text-navy-900 tabular-nums">
                  {formatMeter(tideAnalysis.current.depthM)}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {tideAnalysis.estuaryMessage}
                </p>
              </div>
            </div>

            {/* Cuaca zona terpilih */}
            {activeZoneEval && (
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                    <Compass
                      className="size-3.5 text-navy-700"
                      aria-hidden="true"
                    />
                    {activeZoneEval.zone.code} — {activeZoneEval.zone.name}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      activeZoneEval.result.waveStatus === "aman"
                        ? "bg-safe-50 text-safe-700"
                        : activeZoneEval.result.waveStatus === "waspada"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-700"
                    }`}
                  >
                    {activeZoneEval.result.waveStatus.toUpperCase()}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="text-[11px] text-slate-500">Tinggi Ombak</p>
                    <p className="mt-0.5 font-extrabold text-slate-900 tabular-nums">
                      {activeZoneEval.result.waveM.toFixed(1)} m
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3 py-2">
                    <p className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Wind className="size-3" aria-hidden="true" />
                      Angin
                    </p>
                    <p className="mt-0.5 font-extrabold text-slate-900 tabular-nums">
                      {activeZoneEval.result.windKnot} knot
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenTide}
            className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-4 py-2.5 text-xs font-extrabold text-navy-800 transition hover:bg-navy-100"
          >
            <span>Buka Grafik Pasang Surut 24 Jam</span>
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* TIER 3: KAPAL AKTIF BERLAYAR */}
      <OfficerActiveVoyagesList
        voyages={activeVoyages}
        ports={overview?.fleetReadiness.ports ?? []}
        isLoading={isLoading}
        triggeringTripId={triggeringTripId}
        onConfirmArrival={handleConfirmArrivalFromVoyage}
        onTriggerWatchdog={(voyage) => void handleTriggerWatchdog(voyage)}
        onViewDetail={setDetailTripId}
      />

      {/* TIER 4: DETAIL LOG TELEGRAM, AUDIT & KESIAPAN ARMADA */}
      <OfficerDetailLogsPanel
        telegramLogs={overview?.recentTelegramLogs ?? []}
        resolvedAlerts={overview?.recentResolvedAlerts ?? []}
        completedTrips={overview?.recentCompletedTrips ?? []}
        fleetReadiness={overview?.fleetReadiness ?? null}
        onViewDetail={setDetailTripId}
      />

      {/* Dialog Konfirmasi Aksi Petugas */}
      <OfficerActionDialog
        action={dialogAction}
        isSubmitting={isSubmittingAction}
        errorMessage={actionError}
        onClose={() => {
          setDialogAction(null);
          setActionError(null);
        }}
        onConfirmVerifyAlert={handleConfirmVerifyAlert}
        onConfirmEscalateSar={handleConfirmEscalateSar}
        onConfirmCheckinTrip={handleConfirmCheckinTrip}
      />

      {/* Drawer Detail Pelayaran */}
      <OfficerTripDetailDrawer
        tripId={detailTripId}
        onClose={() => setDetailTripId(null)}
      />
    </div>
  );
}
