"use client";

import { useMemo, useState } from "react";
import {
  CheckSquare,
  Clock,
  ExternalLink,
  Eye,
  Fish,
  Loader2,
  MapPin,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Ship,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import type { OfficerActiveVoyage } from "@/client/lib/officer-dashboard-api";
import {
  formatOverdueDuration,
  formatRemainingEta,
  formatWibTime,
} from "./officer-formatters";

type VoyageStatusFilter = "all" | "normal" | "approaching" | "overdue";

interface OfficerActiveVoyagesListProps {
  voyages: OfficerActiveVoyage[];
  ports: string[];
  isLoading: boolean;
  triggeringTripId: number | null;
  onConfirmArrival: (voyage: OfficerActiveVoyage) => void;
  onTriggerWatchdog: (voyage: OfficerActiveVoyage) => void;
  onViewDetail: (tripId: number) => void;
}

function classifyVoyageBucket(
  voyage: OfficerActiveVoyage,
): "overdue" | "approaching" | "normal" {
  if (
    voyage.status === "OVERDUE" ||
    voyage.overdueMinutes > 0 ||
    voyage.activeAlertId !== null
  ) {
    return "overdue";
  }
  if (voyage.minutesUntilEta <= 60) {
    return "approaching";
  }
  return "normal";
}

export function OfficerActiveVoyagesList({
  voyages,
  ports,
  isLoading,
  triggeringTripId,
  onConfirmArrival,
  onTriggerWatchdog,
  onViewDetail,
}: OfficerActiveVoyagesListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<VoyageStatusFilter>("all");
  const [portFilter, setPortFilter] = useState<string>("all");

  const availablePorts = useMemo(() => {
    const set = new Set<string>(ports);
    for (const v of voyages) {
      if (v.departurePortName) set.add(v.departurePortName);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [ports, voyages]);

  const counts = useMemo(() => {
    let normal = 0;
    let approaching = 0;
    let overdue = 0;
    for (const v of voyages) {
      const bucket = classifyVoyageBucket(v);
      if (bucket === "overdue") overdue += 1;
      else if (bucket === "approaching") approaching += 1;
      else normal += 1;
    }
    return { all: voyages.length, normal, approaching, overdue };
  }, [voyages]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return voyages.filter((v) => {
      if (statusFilter !== "all" && classifyVoyageBucket(v) !== statusFilter) {
        return false;
      }
      if (portFilter !== "all" && v.departurePortName !== portFilter) {
        return false;
      }
      if (q) {
        const hay =
          `${v.vesselName} ${v.captainName} ${v.tripCode} ${v.targetZoneCode} ${v.targetZoneName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [voyages, searchQuery, statusFilter, portFilter]);

  const filterPills: { key: VoyageStatusFilter; label: string; count: number }[] =
    [
      { key: "all", label: "Semua", count: counts.all },
      { key: "normal", label: "Normal", count: counts.normal },
      {
        key: "approaching",
        label: "Mendekati ETA",
        count: counts.approaching,
      },
      { key: "overdue", label: "Melebihi ETA", count: counts.overdue },
    ];

  return (
    <section
      aria-labelledby="active-voyages-heading"
      className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      {/* Header & controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
            <Radio className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="active-voyages-heading"
              className="text-base font-extrabold text-slate-900 sm:text-lg"
            >
              Kapal Aktif Berlayar ({voyages.length})
            </h2>
            <p className="text-xs text-slate-500">
              Pantau progres ETA, posisi GPS terakhir, kesiapan bekal, dan aksi
              posko lintas armada.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-48 flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nakhoda, kapal, kode..."
              aria-label="Cari kapal aktif berlayar"
              className="min-h-10 w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-8 text-xs font-semibold text-slate-900 outline-none transition focus:border-navy-500 focus:bg-white focus:ring-2 focus:ring-navy-100"
            />
          </div>

          <select
            value={portFilter}
            onChange={(e) => setPortFilter(e.target.value)}
            aria-label="Filter pelabuhan keberangkatan"
            className="min-h-10 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-bold text-slate-700 outline-none transition focus:border-navy-500 focus:bg-white focus:ring-2 focus:ring-navy-100"
          >
            <option value="all">Semua Pelabuhan</option>
            {availablePorts.map((port) => (
              <option key={port} value={port}>
                {port}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filter pills */}
      <div
        role="group"
        aria-label="Filter status pelayaran aktif"
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {filterPills.map((pill) => {
          const active = statusFilter === pill.key;
          return (
            <button
              key={pill.key}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(pill.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-navy-800 text-white shadow-xs"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* List */}
      {isLoading && voyages.length === 0 ? (
        <div className="mt-4 space-y-2.5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl bg-slate-100"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
          <Ship className="size-7 text-slate-400" aria-hidden="true" />
          <p className="text-sm font-bold text-slate-700">
            {voyages.length === 0
              ? "Belum ada kapal yang sedang berlayar saat ini."
              : "Tidak ada pelayaran yang cocok dengan filter pencarian."}
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((voyage) => {
            const bucket = classifyVoyageBucket(voyage);
            const isOverdue = bucket === "overdue";
            const isApproaching = bucket === "approaching";
            const isTriggering = triggeringTripId === voyage.tripId;

            const badgeClass = isOverdue
              ? "bg-red-100 text-red-700"
              : isApproaching
                ? "bg-amber-100 text-amber-800"
                : "bg-safe-50 text-safe-700";

            const badgeLabel = isOverdue
              ? `Telat ${formatOverdueDuration(voyage.overdueMinutes)}`
              : isApproaching
                ? formatRemainingEta(voyage.minutesUntilEta)
                : "Normal";

            const barClass = isOverdue
              ? "bg-red-600"
              : isApproaching
                ? "bg-amber-500"
                : "bg-emerald-600";

            const checklistPct =
              voyage.checklistTotalCount > 0
                ? Math.round(
                    (voyage.checklistReadyCount / voyage.checklistTotalCount) *
                      100,
                  )
                : 0;

            return (
              <li
                key={voyage.tripId}
                className={`rounded-2xl border p-4 transition ${
                  isOverdue
                    ? "border-red-200 bg-red-50/40"
                    : isApproaching
                      ? "border-amber-200 bg-amber-50/30"
                      : "border-slate-200/80 bg-slate-50/50"
                }`}
              >
                <div className="grid gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1.15fr)_auto] xl:items-center">
                  {/* Kolom 1: Kapal, nakhoda, zona, target ikan */}
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-extrabold text-slate-900">
                        {voyage.vesselName}
                      </span>
                      <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 ring-1 ring-slate-200 tabular-nums">
                        {voyage.tripCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${badgeClass}`}
                      >
                        {badgeLabel}
                      </span>
                    </div>

                    <p className="text-xs font-medium text-slate-600">
                      Nakhoda: <strong>{voyage.captainName}</strong> ·{" "}
                      {voyage.departurePortName}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="font-semibold text-slate-700">
                        {voyage.targetZoneCode} — {voyage.targetZoneName}
                      </span>
                      {voyage.targetFishes.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Fish
                            className="size-3 text-sky-600"
                            aria-hidden="true"
                          />
                          {voyage.targetFishes.slice(0, 3).join(", ")}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Kolom 2: Progress ETA, GPS, profit, checklist */}
                  <div className="min-w-0 space-y-2">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" aria-hidden="true" />
                          {formatWibTime(voyage.plannedDepartureAt)}
                        </span>
                        <span className="font-bold text-slate-800">
                          {voyage.progressPct}%
                        </span>
                        <span>ETA {formatWibTime(voyage.estimatedReturnAt)}</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className={`h-full rounded-full transition-all ${barClass}`}
                          style={{ width: `${voyage.progressPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1 font-bold text-safe-700 tabular-nums">
                        Est. {formatRupiah(voyage.estimatedNetProfit)}
                      </span>

                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <CheckSquare
                          className="size-3 text-navy-600"
                          aria-hidden="true"
                        />
                        Bekal {voyage.checklistReadyCount}/
                        {voyage.checklistTotalCount} ({checklistPct}%)
                      </span>

                      {voyage.lastKnownGps ? (
                        <a
                          href={voyage.lastKnownGps.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-navy-700 hover:underline tabular-nums"
                        >
                          <MapPin className="size-3" aria-hidden="true" />
                          GPS {formatWibTime(voyage.lastKnownGps.recordedAt)}
                          <ExternalLink
                            className="size-2.5"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <MapPin className="size-3" aria-hidden="true" />
                          GPS belum masuk
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Kolom 3: Aksi */}
                  <div className="flex flex-wrap items-center gap-1.5 xl:justify-end">
                    <button
                      type="button"
                      onClick={() => onConfirmArrival(voyage)}
                      className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-safe-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800"
                    >
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      <span>Konfirmasi Sandar</span>
                    </button>

                    {!voyage.activeAlertId && (
                      <button
                        type="button"
                        onClick={() => onTriggerWatchdog(voyage)}
                        disabled={isTriggering}
                        title="Simulasikan keterlambatan watchdog untuk demo"
                        className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-50 disabled:opacity-60"
                      >
                        {isTriggering ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldAlert
                            className="size-3.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>Simulasi Telat</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onViewDetail(voyage.tripId)}
                      className="inline-flex min-h-9 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>Detail</span>
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
