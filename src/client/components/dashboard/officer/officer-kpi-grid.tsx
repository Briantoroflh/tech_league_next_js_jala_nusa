"use client";

import {
  AlertTriangle,
  Anchor,
  CheckCircle2,
  Ship,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import type { DashboardSummaryData } from "@/client/lib/trips-api";

interface OfficerKpiGridProps {
  summary: DashboardSummaryData | null;
  overdueAlertsCount: number;
  isLoading: boolean;
}

export function OfficerKpiGrid({
  summary,
  overdueAlertsCount,
  isLoading,
}: OfficerKpiGridProps) {
  const overdueCount = Math.max(
    summary?.overdueTrips ?? 0,
    overdueAlertsCount,
  );
  const isOverdueCritical = overdueCount > 0;

  const estimatedProfit = summary?.estimatedProfitThisMonth ?? 0;
  const actualProfit = summary?.actualProfitThisMonth ?? 0;
  const realizationPct =
    estimatedProfit > 0
      ? Math.round((actualProfit / estimatedProfit) * 100)
      : 0;

  if (isLoading && !summary) {
    return (
      <section
        aria-label="Ringkasan KPI armada"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
          />
        ))}
      </section>
    );
  }

  return (
    <section
      aria-label="Ringkasan KPI armada"
      className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
    >
      {/* 1. Total kapal terdaftar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
          <Ship className="size-3.5 shrink-0 text-navy-700" aria-hidden="true" />
          <span className="truncate">Kapal Terdaftar</span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-slate-900 tabular-nums">
          {summary?.totalVessels ?? 0}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
          Total armada posko
        </p>
      </div>

      {/* 2. Sedang berlayar */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
          <Anchor className="size-3.5 shrink-0 text-sky-600" aria-hidden="true" />
          <span className="truncate">Sedang Berlayar</span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-navy-900 tabular-nums">
          {summary?.vesselsAtSea ?? 0}
          <span className="ml-1 text-xs font-semibold text-slate-500">
            ({summary?.activeTrips ?? 0} trip)
          </span>
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
          {summary?.vesselOccupancyPct ?? 0}% okupansi armada
        </p>
      </div>

      {/* 3. Alert melebihi estimasi */}
      <div
        className={`rounded-2xl border p-4 shadow-sm shadow-slate-900/5 transition-colors ${
          isOverdueCritical
            ? "border-red-300 bg-danger-50"
            : "border-slate-200/90 bg-white"
        }`}
      >
        <div
          className={`flex items-center gap-1.5 text-[11px] font-bold ${
            isOverdueCritical ? "text-red-700" : "text-slate-500"
          }`}
        >
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Melebihi Estimasi</span>
        </div>
        <p
          className={`mt-2 text-2xl font-extrabold tabular-nums ${
            isOverdueCritical ? "text-red-700" : "text-slate-900"
          }`}
        >
          {overdueCount}
        </p>
        <p
          className={`mt-0.5 text-[11px] font-medium ${
            isOverdueCritical ? "text-red-700/90" : "text-slate-500"
          }`}
        >
          {isOverdueCritical ? "Perlu tindakan segera" : "Semua sesuai ETA"}
        </p>
      </div>

      {/* 4. Sandar aman / selesai */}
      <div className="rounded-2xl border border-emerald-200/80 bg-safe-50/50 p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-safe-700">
          <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">Sandar Aman</span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-safe-700 tabular-nums">
          {summary?.completedTrips ?? 0}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-emerald-800/80 tabular-nums">
          {summary?.successRatePct ?? 0}% tingkat sukses
        </p>
      </div>

      {/* 5. Estimasi untung bulan ini */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
          <TrendingUp
            className="size-3.5 shrink-0 text-navy-700"
            aria-hidden="true"
          />
          <span className="truncate">Estimasi Untung</span>
        </div>
        <p
          className="mt-2 truncate text-lg font-extrabold text-slate-900 tabular-nums sm:text-xl"
          title={formatRupiah(estimatedProfit)}
        >
          {formatRupiah(estimatedProfit)}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
          Bulan ini
        </p>
      </div>

      {/* 6. Realisasi untung bulan ini */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
          <Wallet
            className="size-3.5 shrink-0 text-safe-700"
            aria-hidden="true"
          />
          <span className="truncate">Realisasi Untung</span>
        </div>
        <p
          className="mt-2 truncate text-lg font-extrabold text-safe-700 tabular-nums sm:text-xl"
          title={formatRupiah(actualProfit)}
        >
          {formatRupiah(actualProfit)}
        </p>
        <p className="mt-0.5 text-[11px] font-medium text-slate-500 tabular-nums">
          {estimatedProfit > 0 ? `${realizationPct}% dari estimasi` : "Bulan ini"}
        </p>
      </div>
    </section>
  );
}
