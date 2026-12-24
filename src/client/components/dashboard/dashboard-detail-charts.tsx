"use client";

import { useMemo } from "react";
import type { ChartConfiguration } from "chart.js";
import { Fuel, PieChart, Waves } from "lucide-react";
import { ChartJsCanvas } from "@/client/components/dashboard/chart-js-canvas";
import type { ZoneSummaryItem } from "@/client/components/dashboard/dashboard-stats";
import { formatRupiah, formatWave } from "@/client/lib/demo-data";
import {
  SAFE_ESTUARY_DEPTH_M,
  formatMeter,
  type TideHourPoint,
} from "@/lib/tide-data";

interface DashboardDetailChartsProps {
  recommended: ZoneSummaryItem;
  evaluations: ZoneSummaryItem[];
  fuelLiters?: number;
  tideHours: TideHourPoint[];
  currentHour: number;
  onOpenTide: () => void;
}

export default function DashboardDetailCharts({
  recommended,
  evaluations,
  fuelLiters = 40,
  tideHours,
  currentHour,
  onOpenTide,
}: DashboardDetailChartsProps) {
  const { zone, result } = recommended;
  const totalCapital = result.fuelCost + result.iceCost;
  const profitForChart = Math.max(0, result.netProfit);
  const breakEvenKg =
    zone.tpiPricePerKg > 0
      ? Math.ceil(totalCapital / zone.tpiPricePerKg)
      : 0;
  const profitRatio =
    totalCapital > 0 ? result.grossIncome / totalCapital : 0;

  const orderedZones = useMemo(
    () =>
      ["A", "B", "C"]
        .map((id) => evaluations.find((item) => item.zone.id === id))
        .filter((item): item is ZoneSummaryItem => Boolean(item)),
    [evaluations],
  );

  // 1. Doughnut Chart: Komposisi Modal & Untung
  const costBreakdownConfig = useMemo<ChartConfiguration<"doughnut">>(
    () => ({
      type: "doughnut",
      data: {
        labels: ["Solar", "Es Balok", "Untung Bersih"],
        datasets: [
          {
            data: [result.fuelCost, result.iceCost, profitForChart],
            backgroundColor: ["#1f3c8f", "#0ea5e9", "#0b7f55"],
            borderColor: "#ffffff",
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        cutout: "62%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              padding: 12,
              font: { size: 11, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const val = Number(ctx.parsed ?? 0);
                const total = result.fuelCost + result.iceCost + profitForChart;
                const pct = total > 0 ? Math.round((val / total) * 100) : 0;
                return `${ctx.label}: ${formatRupiah(val)} (${pct}%)`;
              },
            },
          },
        },
      },
    }),
    [result.fuelCost, result.iceCost, profitForChart],
  );

  // 2. Mixed Chart: Efisiensi Untung per Liter Solar vs Tinggi Ombak
  const efficiencyConfig = useMemo<ChartConfiguration<"bar" | "line">>(
    () => ({
      type: "bar",
      data: {
        labels: orderedZones.map((item) => item.zone.code),
        datasets: [
          {
            type: "bar",
            label: "Untung / Liter Solar (Rp)",
            data: orderedZones.map((item) =>
              Math.round(item.result.netProfit / Math.max(1, fuelLiters)),
            ),
            backgroundColor: orderedZones.map((item) =>
              item.result.blockedByDanger ? "#fecaca" : "#3b5fc4",
            ),
            borderColor: orderedZones.map((item) =>
              item.result.blockedByDanger ? "#dc2626" : "#1f3c8f",
            ),
            borderWidth: 1.5,
            borderRadius: 8,
            maxBarThickness: 42,
            yAxisID: "yProfit",
          },
          {
            type: "line",
            label: "Tinggi Ombak (m)",
            data: orderedZones.map((item) => item.result.waveM),
            borderColor: "#ff6d00",
            backgroundColor: "#ff6d00",
            borderWidth: 2.5,
            pointRadius: 5,
            pointHoverRadius: 7,
            tension: 0.25,
            yAxisID: "yWave",
          },
        ],
      },
      options: {
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 10,
              boxHeight: 10,
              usePointStyle: true,
              font: { size: 11, weight: 600 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                if (ctx.dataset.yAxisID === "yWave") {
                  return `Ombak: ${formatWave(Number(ctx.parsed.y ?? 0))}`;
                }
                return `Untung/L: ${formatRupiah(Number(ctx.parsed.y ?? 0))}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 12, weight: 700 }, color: "#334155" },
          },
          yProfit: {
            type: "linear",
            position: "left",
            beginAtZero: true,
            grid: { color: "#e8eef8" },
            ticks: {
              font: { size: 10 },
              callback: (val) => `${Math.round(Number(val) / 1000)} rb`,
            },
          },
          yWave: {
            type: "linear",
            position: "right",
            beginAtZero: true,
            suggestedMax: 2.5,
            grid: { drawOnChartArea: false },
            ticks: {
              font: { size: 10 },
              color: "#c2410c",
              callback: (val) => `${Number(val).toFixed(1)} m`,
            },
          },
        },
      },
    }),
    [orderedZones, fuelLiters],
  );

  // 3. Line/Area Chart: Prakiraan Air Muara 24 Jam (Preview)
  const tideChartConfig = useMemo<ChartConfiguration<"line">>(
    () => ({
      type: "line",
      data: {
        labels: tideHours.map((pt) => `${String(pt.hour).padStart(2, "0")}:00`),
        datasets: [
          {
            label: "Tinggi Air Muara (m)",
            data: tideHours.map((pt) => pt.depthM),
            borderColor: "#1f3c8f",
            backgroundColor: "rgba(14, 165, 233, 0.16)",
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointRadius: tideHours.map((pt) => (pt.hour === currentHour ? 6 : 0)),
            pointHoverRadius: 5,
            pointBackgroundColor: tideHours.map((pt) =>
              pt.hour === currentHour ? "#ff6d00" : "#1f3c8f",
            ),
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
          },
          {
            label: `Batas Aman (${formatMeter(SAFE_ESTUARY_DEPTH_M)})`,
            data: tideHours.map(() => SAFE_ESTUARY_DEPTH_M),
            borderColor: "#0b7f55",
            borderWidth: 1.5,
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: {
            position: "bottom",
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
                `${ctx.dataset.label}: ${formatMeter(Number(ctx.parsed.y ?? 0))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              maxTicksLimit: 6,
              font: { size: 10 },
            },
          },
          y: {
            min: 0.3,
            max: 1.9,
            grid: { color: "#e8eef8" },
            ticks: {
              font: { size: 10 },
              callback: (val) => `${Number(val).toFixed(1)} m`,
            },
          },
        },
      },
    }),
    [tideHours, currentHour],
  );

  return (
    <section
      aria-label="Detail keuangan, efisiensi solar, dan pasang surut muara"
      className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
    >
      {/* Detail 1: Komposisi Modal & Target Balik Modal */}
      <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
          Rincian Biaya · {zone.code}
        </p>
        <h2 className="mt-0.5 flex items-center gap-2 text-base font-extrabold text-slate-900">
          <PieChart className="size-4 text-navy-700" aria-hidden="true" />
          Komposisi Modal &amp; Untung
        </h2>

        <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-slate-50 px-3 py-2">
            <span className="block text-[11px] text-slate-500">Balik Modal</span>
            <strong className="text-sm font-extrabold text-slate-900">
              {breakEvenKg} kg ikan
            </strong>
          </div>
          <div className="rounded-xl bg-safe-50/70 px-3 py-2">
            <span className="block text-[11px] text-safe-700">Hasil vs Modal</span>
            <strong className="text-sm font-extrabold text-safe-700">
              {profitRatio.toLocaleString("id-ID", { maximumFractionDigits: 1 })}× modal
            </strong>
          </div>
        </div>

        <div className="mt-3 flex-1">
          <ChartJsCanvas
            config={costBreakdownConfig}
            ariaLabel={`Diagram donat komposisi biaya solar, es balok, dan untung bersih untuk ${zone.code}`}
            className="h-52 w-full"
          />
        </div>
      </article>

      {/* Detail 2: Efisiensi Solar vs Ombak */}
      <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
          Efisiensi &amp; Risiko
        </p>
        <h2 className="mt-0.5 flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Fuel className="size-4 text-navy-700" aria-hidden="true" />
          Untung per Liter Solar vs Ombak
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Asumsi {fuelLiters} L solar. Batang tinggi &amp; garis rendah adalah pilihan terbaik.
        </p>

        <div className="mt-3 flex-1">
          <ChartJsCanvas
            config={efficiencyConfig}
            ariaLabel="Grafik kombinasi keuntungan per liter solar dan tinggi ombak untuk Zona A, B, dan C"
            className="h-56 w-full"
          />
        </div>
      </article>

      {/* Detail 3: Prakiraan Pasang Surut Muara 24 Jam */}
      <article className="flex min-w-0 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 md:col-span-2 xl:col-span-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
              Jendela Waktu Muara
            </p>
            <h2 className="mt-0.5 flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Waves className="size-4 text-sky-600" aria-hidden="true" />
              Air Muara 24 Jam
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenTide}
            className="shrink-0 text-xs font-bold text-navy-700 underline-offset-2 hover:underline"
          >
            Detail →
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Titik oranye menunjukkan jam sekarang ({String(currentHour).padStart(2, "0")}:00 WIB).
        </p>

        <div className="mt-3 flex-1">
          <ChartJsCanvas
            config={tideChartConfig}
            ariaLabel="Grafik garis prakiraan tinggi air muara selama 24 jam"
            className="h-56 w-full"
          />
        </div>
      </article>
    </section>
  );
}
