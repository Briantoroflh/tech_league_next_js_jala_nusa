"use client";

import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import { BarChart3, TrendingUp } from "lucide-react";
import { ChartJsCanvas } from "@/client/components/dashboard/chart-js-canvas";
import type { ZoneSummaryItem } from "@/client/components/dashboard/dashboard-stats";
import { formatRupiah, type DemoZone } from "@/client/lib/demo-data";
import type { DashboardSummaryData } from "@/client/lib/trips-api";

interface DashboardProfitChartsProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  onSelectZone: (id: DemoZone["id"]) => void;
  dashboardSummary: DashboardSummaryData | null;
}

const DEMO_MONTHLY_FALLBACK = {
  estimatedProfit: 2_040_000,
  actualProfit: 2_210_000,
  successRatePct: 92,
  completedTrips: 3,
};

function formatCompactRupiah(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000).toLocaleString("id-ID")} rb`;
  }
  return `${sign}Rp ${abs.toLocaleString("id-ID")}`;
}

export default function DashboardProfitCharts({
  evaluations,
  activeZoneId,
  onSelectZone,
  dashboardSummary,
}: DashboardProfitChartsProps) {
  const hasRealSummary =
    dashboardSummary !== null &&
    (dashboardSummary.estimatedProfitThisMonth > 0 ||
      dashboardSummary.actualProfitThisMonth > 0 ||
      dashboardSummary.completedTrips > 0);

  const estimatedMonth = hasRealSummary
    ? dashboardSummary.estimatedProfitThisMonth
    : DEMO_MONTHLY_FALLBACK.estimatedProfit;
  const actualMonth = hasRealSummary
    ? dashboardSummary.actualProfitThisMonth
    : DEMO_MONTHLY_FALLBACK.actualProfit;
  const successRatePct = hasRealSummary
    ? Math.round(dashboardSummary.successRatePct)
    : DEMO_MONTHLY_FALLBACK.successRatePct;
  const completedTrips = hasRealSummary
    ? dashboardSummary.completedTrips
    : DEMO_MONTHLY_FALLBACK.completedTrips;

  const profitDelta = actualMonth - estimatedMonth;

  const orderedZones = useMemo(
    () =>
      ["A", "B", "C"]
        .map((id) => evaluations.find((item) => item.zone.id === id))
        .filter((item): item is ZoneSummaryItem => Boolean(item)),
    [evaluations],
  );

  const monthlyConfig = useMemo<ChartConfiguration<"bar">>(
    () => ({
      type: "bar",
      data: {
        labels: ["Estimasi Bulan Ini", "Aktual Terealisasi"],
        datasets: [
          {
            label: "Untung Bersih",
            data: [estimatedMonth, actualMonth],
            backgroundColor: ["#1f3c8f", actualMonth >= estimatedMonth ? "#0b7f55" : "#f59e0b"],
            borderRadius: 10,
            maxBarThickness: 64,
          },
        ],
      },
      options: {
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => formatRupiah(Number(ctx.parsed.y ?? 0)),
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 12, weight: 700 }, color: "#334155" },
          },
          y: {
            beginAtZero: true,
            grid: { color: "#e8eef8" },
            ticks: {
              font: { size: 11 },
              callback: (val) => formatCompactRupiah(Number(val)),
            },
          },
        },
      },
    }),
    [estimatedMonth, actualMonth],
  );

  const zoneCompareConfig = useMemo<ChartConfiguration<"bar">>(
    () => ({
      type: "bar",
      data: {
        labels: orderedZones.map(
          ({ zone }) => `${zone.code}${zone.id === activeZoneId ? " ★" : ""}`,
        ),
        datasets: [
          {
            label: "Untung Bersih",
            data: orderedZones.map(({ result }) => result.netProfit),
            backgroundColor: orderedZones.map(({ result }) =>
              result.blockedByDanger ? "#dc2626" : "#0b7f55",
            ),
            borderRadius: 8,
            maxBarThickness: 38,
          },
          {
            label: "Modal (Solar + Es)",
            data: orderedZones.map(
              ({ result }) => result.fuelCost + result.iceCost,
            ),
            backgroundColor: "#c3d3f7",
            borderRadius: 8,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        onClick: (_event, elements) => {
          const hit = elements[0];
          if (!hit) return;
          const target = orderedZones[hit.index];
          if (target) onSelectZone(target.zone.id);
        },
        plugins: {
          legend: {
            position: "top",
            align: "end",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              font: { size: 11, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                `${ctx.dataset.label}: ${formatRupiah(Number(ctx.parsed.y ?? 0))}`,
              afterBody: (items) => {
                const idx = items[0]?.dataIndex;
                const zoneItem = idx !== undefined ? orderedZones[idx] : null;
                if (!zoneItem) return [];
                return zoneItem.result.blockedByDanger
                  ? ["⚠ Ombak tinggi — hindari zona ini"]
                  : [`Ombak ${zoneItem.result.waveM.toLocaleString("id-ID")} m · Aman`];
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 12, weight: 700 }, color: "#334155" },
          },
          y: {
            grid: { color: "#e8eef8" },
            ticks: {
              font: { size: 11 },
              callback: (val) => formatCompactRupiah(Number(val)),
            },
          },
        },
      },
    }),
    [orderedZones, activeZoneId, onSelectZone],
  );

  return (
    <section
      aria-label="Ringkasan keuntungan dan perbandingan zona"
      className="grid gap-5 lg:grid-cols-[0.95fr_1.05fr]"
    >
      {/* Chart 1: Untung Aktual vs Estimasi Bulan Ini */}
      <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
              Ringkasan Usaha
            </p>
            <h2 className="mt-0.5 flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <TrendingUp className="size-4.5 text-safe-700" aria-hidden="true" />
              Untung Bulan Ini vs Estimasi
            </h2>
          </div>

          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
              hasRealSummary
                ? "bg-safe-50 text-safe-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            {hasRealSummary ? "Data Aktual" : "Contoh Data"}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
          <span>
            Selisih:{" "}
            <strong
              className={
                profitDelta >= 0 ? "text-safe-700" : "text-amber-700"
              }
            >
              {profitDelta >= 0 ? "+" : ""}
              {formatRupiah(profitDelta)}
            </strong>
          </span>
          <span>
            Trip selesai: <strong className="text-slate-900">{completedTrips}</strong>
          </span>
          <span>
            Keberhasilan: <strong className="text-slate-900">{successRatePct}%</strong>
          </span>
        </div>

        <div className="mt-4 flex-1">
          <ChartJsCanvas
            config={monthlyConfig}
            ariaLabel="Grafik batang perbandingan estimasi dan realisasi keuntungan bulan ini"
            className="h-52 w-full sm:h-56"
          />
        </div>
      </article>

      {/* Chart 2: Perbandingan Untung Bersih vs Modal per Zona */}
      <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
              Perbandingan Zona
            </p>
            <h2 className="mt-0.5 flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <BarChart3 className="size-4.5 text-navy-700" aria-hidden="true" />
              Untung Bersih vs Modal per Zona
            </h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Ketuk batang untuk pilih zona
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Membandingkan perkiraan uang bersih dan total biaya solar &amp; es di tiap zona.
        </p>

        <div className="mt-3 flex-1">
          <ChartJsCanvas
            config={zoneCompareConfig}
            ariaLabel="Grafik batang perbandingan keuntungan bersih dan modal antar Zona A, Zona B, dan Zona C"
            className="h-52 w-full sm:h-56"
          />
        </div>
      </article>
    </section>
  );
}
