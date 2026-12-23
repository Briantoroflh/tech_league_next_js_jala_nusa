"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Fish,
  Fuel,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Snowflake,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import type { PendingPlanItem } from "@/client/lib/agent-orchestrator-api";
import {
  fetchTripDetail,
  postTripCheckin,
  type CheckinTripResponse,
  type TripDetailData,
  type TripListItem,
  type TripStatus,
} from "@/client/lib/trips-api";

function formatWibTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

const ACTIVE_TRIP_STATUS_META: Record<
  Extract<TripStatus, "APPROVED" | "IN_PROGRESS" | "OVERDUE">,
  { label: string; badgeCls: string; cardAccent: string }
> = {
  APPROVED: {
    label: "Berjalan · Siap Berangkat",
    badgeCls: "bg-sky-50 text-sky-800 border-sky-200",
    cardAccent: "border-l-4 border-l-navy-700",
  },
  IN_PROGRESS: {
    label: "Sedang Berlayar",
    badgeCls: "bg-emerald-50 text-emerald-800 border-emerald-200",
    cardAccent: "border-l-4 border-l-safe-700",
  },
  OVERDUE: {
    label: "Melewati Batas Waktu",
    badgeCls: "bg-rose-50 text-rose-700 border-rose-200",
    cardAccent: "border-l-4 border-l-danger-500",
  },
};

export function PlannerCardListView({
  activeTrips,
  pendingPlans,
  isLoading,
  error,
  deletingSessionId,
  onRefresh,
  onCreateNew,
  onOpenActiveTrip,
  onOpenPendingPlan,
  onDeletePendingPlan,
}: {
  activeTrips: TripListItem[];
  pendingPlans: PendingPlanItem[];
  isLoading: boolean;
  error: string | null;
  deletingSessionId: string | null;
  onRefresh: () => void;
  onCreateNew: () => void;
  onOpenActiveTrip: (trip: TripListItem) => void;
  onOpenPendingPlan: (plan: PendingPlanItem) => void;
  onDeletePendingPlan: (sessionId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "active">(
    "all",
  );
  const [confirmDeletePlan, setConfirmDeletePlan] =
    useState<PendingPlanItem | null>(null);

  useEffect(() => {
    if (!confirmDeletePlan) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDeletePlan(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmDeletePlan]);

  const totalItems = activeTrips.length + pendingPlans.length;
  const showPending = statusFilter === "all" || statusFilter === "pending";
  const showActive = statusFilter === "all" || statusFilter === "active";
  const filteredCount =
    (showPending ? pendingPlans.length : 0) +
    (showActive ? activeTrips.length : 0);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      {/* Header Aksi & Ringkasan */}
      <div className="mb-6 flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:p-6">
        <div className="space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Daftar Perencanaan Melaut
          </p>
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Rencana Berjalan &amp; Menunggu Izin
          </h1>
          <p className="text-xs text-slate-500 sm:text-sm">
            Pilih rencana yang sedang berjalan untuk melihat detail dan lapor
            sampai dermaga, atau tinjau hasil AI yang masih menunggu izin
            nelayan.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:text-sm"
          >
            <RefreshCw
              className={`size-4 ${isLoading ? "animate-spin" : ""}`}
              aria-hidden
            />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-navy-700 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-navy-900/15 transition hover:bg-navy-800 active:scale-[0.99] sm:text-sm"
          >
            <Plus className="size-4" aria-hidden />
            Buat Rencana Baru
          </button>
        </div>
      </div>

      {/* Summary Chips / Filter Grouping */}
      <div
        role="group"
        aria-label="Filter status rencana"
        className="mb-5 flex flex-wrap items-center gap-2.5 text-xs font-bold"
      >
        <button
          type="button"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
            statusFilter === "all"
              ? "border-navy-700 bg-navy-700 text-white shadow-sm"
              : "border-slate-200 bg-white text-slate-700 shadow-2xs hover:border-navy-300 hover:bg-navy-50"
          }`}
        >
          Total: {totalItems} Rencana
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === "pending"}
          onClick={() => setStatusFilter("pending")}
          className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
            statusFilter === "pending"
              ? "border-amber-500 bg-amber-500 text-[#0e1636] shadow-sm"
              : "border-amber-200 bg-warn-50 text-amber-900 hover:border-amber-400 hover:bg-amber-100"
          }`}
        >
          <Sparkles className="size-3.5" aria-hidden />
          {pendingPlans.length} Menunggu Izin Nelayan
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === "active"}
          onClick={() => setStatusFilter("active")}
          className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-safe-700 ${
            statusFilter === "active"
              ? "border-safe-700 bg-safe-700 text-white shadow-sm"
              : "border-emerald-200 bg-safe-50 text-safe-700 hover:border-emerald-400 hover:bg-emerald-100"
          }`}
        >
          <Ship className="size-3.5" aria-hidden />
          {activeTrips.length} Sedang Berjalan
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-danger-500/30 bg-danger-50 px-4 py-3 text-xs font-semibold text-danger-500 sm:text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{error}</span>
        </div>
      )}

      {isLoading && totalItems === 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="h-48 animate-pulse rounded-3xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : totalItems === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-navy-50 text-navy-700">
            <Ship className="size-7" aria-hidden />
          </span>
          <h2 className="mt-4 text-lg font-extrabold text-slate-900">
            Belum ada perencanaan berjalan atau menunggu izin
          </h2>
          <p className="mt-1.5 max-w-md text-xs text-slate-500 sm:text-sm">
            Mulai buat rencana melaut baru dengan AI untuk menentukan zona aman,
            kebutuhan solar &amp; es, serta estimasi keuntungan.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-navy-700 px-6 py-3 text-sm font-bold text-white shadow-md shadow-navy-900/15 transition hover:bg-navy-800"
          >
            <Plus className="size-4" aria-hidden />
            Buat Rencana Baru
          </button>
        </div>
      ) : filteredCount === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <h2 className="text-base font-extrabold text-slate-900">
            Tidak ada rencana pada filter ini
          </h2>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            {statusFilter === "pending"
              ? "Saat ini tidak ada draft rencana yang menunggu izin nelayan."
              : "Saat ini tidak ada pelayaran yang sedang berjalan."}
          </p>
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
          >
            Tampilkan Semua Rencana
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Section 1: Menunggu Izin Nelayan (WAITING_HITL) */}
          {showPending && pendingPlans.length > 0 && (
            <section aria-labelledby="pending-plans-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                  <Sparkles className="size-4" aria-hidden />
                </span>
                <h2
                  id="pending-plans-heading"
                  className="text-base font-extrabold text-slate-900"
                >
                  Menunggu Izin Nelayan ({pendingPlans.length})
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {pendingPlans.map((plan) => {
                  const recZone =
                    plan.zones.find(
                      (z) => z.zoneId === plan.recommendedZoneId,
                    ) ??
                    plan.zones.find(
                      (z) => z.reachable && !z.blockedByDanger,
                    ) ??
                    plan.zones[0];
                  const isDeleting = deletingSessionId === plan.sessionId;

                  return (
                    <div
                      key={plan.sessionId}
                      className="group flex flex-col justify-between rounded-3xl border border-amber-200 border-l-4 border-l-amber-500 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-warn-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                            <Sparkles className="size-3" aria-hidden />
                            Menunggu Izin Nelayan
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold text-slate-400">
                              {formatWibTime(plan.createdAt)} WIB
                            </span>
                            <button
                              type="button"
                              disabled={isDeleting}
                              onClick={() => setConfirmDeletePlan(plan)}
                              aria-label={`Hapus draft rencana ${plan.vesselName}`}
                              className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 disabled:opacity-60"
                            >
                              {isDeleting ? (
                                <Loader2
                                  className="size-3 animate-spin"
                                  aria-hidden
                                />
                              ) : (
                                <Trash2 className="size-3" aria-hidden />
                              )}
                              Hapus
                            </button>
                          </div>
                        </div>

                        <h3 className="mt-3 text-base font-extrabold text-slate-900 sm:text-lg">
                          {plan.vesselName}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <MapPin className="size-3.5 text-navy-600" aria-hidden />
                          <span>
                            {plan.homePortName}
                            {recZone
                              ? ` → ${recZone.zoneCode} (${recZone.zoneName})`
                              : ""}
                          </span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <Fuel className="size-3 text-navy-700" aria-hidden />
                            {plan.fuelLiters} L
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <Snowflake className="size-3 text-sky-600" aria-hidden />
                            {plan.iceKg} kg
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <Clock className="size-3 text-navy-600" aria-hidden />
                            {plan.departureTime}–{plan.returnEta} WIB
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            Estimasi Untung Bersih
                          </p>
                          <p className="text-base font-extrabold text-safe-700">
                            {recZone ? formatRupiah(recZone.netProfit) : "-"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenPendingPlan(plan)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-[#0e1636] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
                        >
                          Tinjau Hasil AI
                          <ArrowRight className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 2: Rencana / Pelayaran Sedang Berjalan */}
          {showActive && activeTrips.length > 0 && (
            <section aria-labelledby="active-trips-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-7 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
                  <Ship className="size-4" aria-hidden />
                </span>
                <h2
                  id="active-trips-heading"
                  className="text-base font-extrabold text-slate-900"
                >
                  Sedang Berjalan ({activeTrips.length})
                </h2>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {activeTrips.map((trip) => {
                  const statusMeta =
                    ACTIVE_TRIP_STATUS_META[
                      trip.status as "APPROVED" | "IN_PROGRESS" | "OVERDUE"
                    ] ?? ACTIVE_TRIP_STATUS_META.APPROVED;

                  return (
                    <button
                      key={trip.tripId}
                      type="button"
                      onClick={() => onOpenActiveTrip(trip)}
                      className={`group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${statusMeta.cardAccent}`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusMeta.badgeCls}`}
                          >
                            {trip.status === "OVERDUE" ? (
                              <ShieldAlert className="size-3" aria-hidden />
                            ) : (
                              <Ship className="size-3" aria-hidden />
                            )}
                            {statusMeta.label}
                          </span>
                          <span className="font-mono text-[11px] font-bold text-slate-400">
                            {trip.tripCode}
                          </span>
                        </div>

                        <h3 className="mt-3 text-base font-extrabold text-slate-900 sm:text-lg">
                          {trip.vesselName}
                          <span className="ml-2 text-xs font-semibold text-slate-500">
                            ({trip.captainName})
                          </span>
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <MapPin className="size-3.5 text-navy-600" aria-hidden />
                          <span>
                            {trip.departurePortName} → {trip.targetZoneCode} (
                            {trip.targetZoneName})
                          </span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs">
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <Fish className="size-3 text-navy-600" aria-hidden />
                            {trip.targetFishes.length > 0
                              ? trip.targetFishes.join(" & ")
                              : "Campuran"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                            <CalendarClock
                              className="size-3 text-navy-600"
                              aria-hidden
                            />
                            {formatWibTime(trip.plannedDepartureAt)} WIB
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                        <div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            Estimasi Untung Bersih
                          </p>
                          <p className="text-base font-extrabold text-safe-700">
                            {formatRupiah(trip.estimatedNetProfit)}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-xl bg-navy-700 px-3.5 py-2 text-xs font-bold text-white transition group-hover:bg-navy-800">
                          Detail &amp; Lapor Pulang
                          <ArrowRight className="size-3.5" aria-hidden />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal Konfirmasi Hapus (gaya SweetAlert) */}
      {confirmDeletePlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-plan-modal-title"
          aria-describedby="delete-plan-modal-desc"
          onClick={() => {
            if (deletingSessionId !== confirmDeletePlan.sessionId) {
              setConfirmDeletePlan(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl ring-1 ring-slate-900/5 sm:p-7"
          >
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-rose-50 text-danger-500 ring-8 ring-rose-50/60">
              <AlertTriangle className="size-8" strokeWidth={2.2} aria-hidden />
            </div>

            <h2
              id="delete-plan-modal-title"
              className="mt-5 text-xl font-extrabold text-slate-900"
            >
              Hapus Rencana Ini?
            </h2>
            <p
              id="delete-plan-modal-desc"
              className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm"
            >
              Draft rencana untuk{" "}
              <strong className="text-slate-800">
                {confirmDeletePlan.vesselName}
              </strong>{" "}
              akan dihapus dari daftar menunggu izin nelayan.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={deletingSessionId === confirmDeletePlan.sessionId}
                onClick={() => setConfirmDeletePlan(null)}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
              >
                No
              </button>
              <button
                type="button"
                disabled={deletingSessionId === confirmDeletePlan.sessionId}
                onClick={() => {
                  const targetSessionId = confirmDeletePlan.sessionId;
                  setConfirmDeletePlan(null);
                  onDeletePendingPlan(targetSessionId);
                }}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-danger-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-rose-500/20 transition hover:brightness-95 disabled:opacity-60"
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function PlannerActiveTripDetailView({
  tripSummary,
  isPetugas,
  onBack,
  onCheckedIn,
}: {
  tripSummary: TripListItem;
  isPetugas: boolean;
  onBack: () => void;
  onCheckedIn: () => void;
}) {
  const [detail, setDetail] = useState<TripDetailData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [actualProfitInput, setActualProfitInput] = useState<number>(
    Math.max(0, Math.round(tripSummary.estimatedNetProfit)),
  );
  const [sliderVal, setSliderVal] = useState(0);
  const [checkingIn, setCheckingIn] = useState(false);
  const [softWarningPending, setSoftWarningPending] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [checkinResult, setCheckinResult] =
    useState<CheckinTripResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetchTripDetail(tripSummary.tripId)
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setActualProfitInput(Math.max(0, Math.round(data.estimatedNetProfit)));
        setLoadError(null);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Gagal memuat detail pelayaran.",
        );
      })
      .finally(() => {
        if (!active) return;
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tripSummary.tripId]);

  const trip = detail;
  const displayStatus = trip?.status ?? tripSummary.status;
  const statusMeta =
    ACTIVE_TRIP_STATUS_META[
      displayStatus as "APPROVED" | "IN_PROGRESS" | "OVERDUE"
    ] ?? ACTIVE_TRIP_STATUS_META.APPROVED;

  const estimatedBaseProfit =
    trip?.estimatedNetProfit ?? tripSummary.estimatedNetProfit;
  const presetValues = Array.from(
    new Set([
      Math.max(0, Math.round((estimatedBaseProfit * 0.85) / 10_000) * 10_000),
      Math.max(0, Math.round(estimatedBaseProfit / 10_000) * 10_000),
      Math.max(0, Math.round((estimatedBaseProfit * 1.15) / 10_000) * 10_000),
    ]),
  );

  const executeCheckIn = async (viaOverride = false) => {
    if (checkingIn || checkinResult) return;

    const diffRatio =
      estimatedBaseProfit > 0
        ? Math.abs(actualProfitInput - estimatedBaseProfit) /
          estimatedBaseProfit
        : 0;
    if (!viaOverride && diffRatio > 0.35 && !softWarningPending) {
      setSoftWarningPending(true);
      setSliderVal(0);
      return;
    }

    setSoftWarningPending(false);
    setCheckinError(null);
    setCheckingIn(true);
    try {
      const result = await postTripCheckin(
        tripSummary.tripId,
        actualProfitInput,
      );
      setCheckinResult(result);
      setSliderVal(100);
      onCheckedIn();
    } catch (err) {
      setSliderVal(0);
      setCheckinError(
        err instanceof Error ? err.message : "Gagal menyimpan check-in.",
      );
    } finally {
      setCheckingIn(false);
    }
  };

  const handleSliderChange = (value: number) => {
    setSliderVal(value);
    if (value >= 96 && !checkingIn && !checkinResult) {
      void executeCheckIn(false);
    }
  };

  const handleSliderRelease = () => {
    if (sliderVal < 96 && !checkinResult) {
      setSliderVal(0);
    }
  };

  const checklistItems = trip?.checklist ?? [];
  const checkedCount = checklistItems.filter((item) => item.isChecked).length;

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:text-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Kembali ke Daftar Rencana
        </button>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            checkinResult
              ? "border-emerald-200 bg-safe-50 text-safe-700"
              : statusMeta.badgeCls
          }`}
        >
          {checkinResult ? (
            <>
              <CheckCircle2 className="size-3.5" aria-hidden />
              Sudah Sampai Dermaga
            </>
          ) : (
            <>
              <Ship className="size-3.5" aria-hidden />
              {statusMeta.label}
            </>
          )}
        </span>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-danger-500/30 bg-danger-50 px-4 py-3 text-xs font-semibold text-danger-500 sm:text-sm"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{loadError}</span>
        </div>
      )}

      {/* Detail Perencanaan & Pelayaran */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-navy-700">
              {tripSummary.tripCode}
            </p>
            <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {trip?.vesselName ?? tripSummary.vesselName} —{" "}
              {trip?.targetZoneCode ?? tripSummary.targetZoneCode} (
              {trip?.targetZoneName ?? tripSummary.targetZoneName})
            </h1>
            <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
              Nakhoda: {trip?.captainName ?? tripSummary.captainName} · Dermaga
              Asal: {trip?.departurePortName ?? tripSummary.departurePortName}
            </p>
          </div>
          {isLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Memuat detail...
            </span>
          )}
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Clock className="size-3.5 text-navy-700" aria-hidden />
              Jadwal Berangkat
            </dt>
            <dd className="mt-1 text-sm font-extrabold text-slate-900">
              {formatWibTime(
                trip?.plannedDepartureAt ?? tripSummary.plannedDepartureAt,
              )}{" "}
              WIB
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <CalendarClock className="size-3.5 text-navy-700" aria-hidden />
              Estimasi Pulang
            </dt>
            <dd className="mt-1 text-sm font-extrabold text-slate-900">
              {formatWibTime(
                trip?.estimatedReturnAt ?? tripSummary.estimatedReturnAt,
              )}{" "}
              WIB
            </dd>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <dt className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Fuel className="size-3.5 text-navy-700" aria-hidden />
              Modal Solar &amp; Es
            </dt>
            <dd className="mt-1 text-sm font-extrabold text-slate-900">
              {trip?.fuelLiters ?? tripSummary.fuelLiters} L ·{" "}
              {trip?.iceKg ?? tripSummary.iceKg} kg
            </dd>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-safe-50/70 p-3.5">
            <dt className="text-xs font-bold text-emerald-800">
              Estimasi Untung Bersih
            </dt>
            <dd className="mt-1 text-base font-extrabold text-safe-700">
              {formatRupiah(estimatedBaseProfit)}
            </dd>
          </div>
        </dl>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-800">
              <Fish className="size-4 text-navy-700" aria-hidden />
              Target Ikan &amp; Jarak
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {(trip?.targetFishes ?? tripSummary.targetFishes).length > 0
                ? (trip?.targetFishes ?? tripSummary.targetFishes).join(" & ")
                : "Ikan Campuran"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Jarak zona:{" "}
              <strong>
                {trip?.distanceKm ?? tripSummary.distanceKm} km
              </strong>{" "}
              · Estimasi kotor:{" "}
              <strong>
                {formatRupiah(
                  trip?.estimatedGrossRevenue ??
                    tripSummary.estimatedGrossRevenue,
                )}
              </strong>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-800">
              <ClipboardCheck className="size-4 text-navy-700" aria-hidden />
              Checklist Bekal &amp; Keselamatan
            </p>
            <p className="mt-2 text-sm font-bold text-slate-900">
              {checklistItems.length > 0
                ? `${checkedCount} dari ${checklistItems.length} item siap`
                : isLoading
                  ? "Memuat checklist..."
                  : "Belum ada item checklist"}
            </p>
            {checklistItems.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {checklistItems.slice(0, 6).map((item) => (
                  <span
                    key={item.itemId}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      item.isChecked
                        ? "bg-safe-50 text-safe-700"
                        : "bg-slate-200/70 text-slate-600"
                    }`}
                  >
                    {item.isChecked ? "✓ " : ""}
                    {item.itemName}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Slider Lapor Sudah Sampai Dermaga */}
      <section
        aria-labelledby="arrival-slider-title"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-safe-700">
          Konfirmasi Kedatangan
        </p>
        <h2
          id="arrival-slider-title"
          className="mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl"
        >
          Geser Slider Saat Sudah Sampai di Dermaga
        </h2>
        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          Masukkan perkiraan hasil bersih aktual hari ini, lalu geser slider ke
          kanan untuk menyelesaikan pelayaran.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block text-xs font-bold text-slate-700">
            Profit Bersih Aktual Hari Ini (Rp)
            <input
              type="number"
              step={10000}
              min={0}
              disabled={Boolean(checkinResult)}
              value={actualProfitInput}
              onChange={(e) =>
                setActualProfitInput(Math.max(0, Number(e.target.value) || 0))
              }
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base font-extrabold text-slate-900 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {presetValues.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={Boolean(checkinResult)}
                onClick={() => setActualProfitInput(preset)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition disabled:opacity-50 ${
                  actualProfitInput === preset
                    ? "border-safe-700 bg-safe-700 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {formatRupiah(preset)}
              </button>
            ))}
          </div>
        </div>

        {/* Slider */}
        <div className="mt-4">
          <div className="relative flex h-14 items-center overflow-hidden rounded-2xl border-2 border-safe-700/30 bg-white px-3 shadow-inner">
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-safe-50 transition-all"
              style={{ width: `${sliderVal}%` }}
              aria-hidden
            />
            <span className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-10 text-xs font-extrabold text-safe-700 sm:text-sm">
              <span>
                {checkinResult
                  ? "Berhasil! Kapal Sudah Tercatat Sampai Dermaga"
                  : checkingIn
                    ? "Menyimpan Laporan Kedatangan..."
                    : sliderVal > 60
                      ? "Lepaskan di kanan untuk Konfirmasi Sampai Dermaga!"
                      : "Geser ke Kanan: Sudah Sampai di Dermaga"}
              </span>
              {!checkinResult && (
                <ChevronRight className="size-4" aria-hidden />
              )}
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderVal}
              disabled={checkingIn || Boolean(checkinResult)}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              onMouseUp={handleSliderRelease}
              onTouchEnd={handleSliderRelease}
              aria-label="Geser slider saat sudah sampai di dermaga"
              className="absolute inset-0 z-20 size-full cursor-grab opacity-0 active:cursor-grabbing disabled:cursor-default"
            />
            <span
              aria-hidden
              className="pointer-events-none absolute top-1.5 z-10 grid size-10 place-items-center rounded-xl bg-safe-700 text-white shadow-sm"
              style={{
                left: `clamp(6px, calc(${sliderVal}% - 20px), calc(100% - 46px))`,
              }}
            >
              {checkinResult ? (
                <CheckCircle2 className="size-5" />
              ) : (
                <ArrowRight className="size-5" />
              )}
            </span>
          </div>

          {softWarningPending && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-warn-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950"
            >
              <span>
                Profit aktual <strong>{formatRupiah(actualProfitInput)}</strong>{" "}
                jauh berbeda dari estimasi ({formatRupiah(estimatedBaseProfit)}
                ). Yakin tetap simpan?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSoftWarningPending(false)}
                  className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={checkingIn}
                  onClick={() => void executeCheckIn(true)}
                  className="rounded-lg bg-safe-700 px-2.5 py-1 text-xs font-bold text-white"
                >
                  {checkingIn ? "Menyimpan..." : "Ya, Simpan"}
                </button>
              </div>
            </div>
          )}

          {checkinError && (
            <p
              role="alert"
              className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-800"
            >
              {checkinError}
            </p>
          )}

          {checkinResult && (
            <div
              role="status"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-safe-50 px-4 py-3 text-xs font-bold text-safe-700 sm:text-sm"
            >
              <span>
                Kedatangan tersimpan oleh {checkinResult.checkedInByName} (
                {formatRupiah(checkinResult.actualProfit)}).
                {checkinResult.closedAlertsCount > 0
                  ? ` ${checkinResult.closedAlertsCount} peringatan Watchdog ditutup.`
                  : ""}
              </span>
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-xl bg-safe-700 px-4 py-2 text-xs font-bold text-white transition hover:brightness-105"
              >
                Kembali ke Daftar
              </button>
            </div>
          )}

          {isPetugas && !checkinResult && (
            <button
              type="button"
              disabled={checkingIn}
              onClick={() => void executeCheckIn(true)}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-800 disabled:opacity-60 sm:text-sm"
            >
              <ShieldCheck className="size-4" aria-hidden />
              {checkingIn
                ? "Memproses Check-In..."
                : "Petugas Dermaga: Tandai Kapal Sudah Kembali (Bantu Nakhoda)"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
