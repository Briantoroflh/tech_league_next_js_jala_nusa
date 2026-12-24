"use client";

import { useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import type { ChartConfiguration } from "chart.js";
import {
  Anchor,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { ChartJsCanvas } from "@/client/components/dashboard/chart-js-canvas";
import { TideHarborCanvas } from "@/components/tide/tide-harbor-canvas";
import {
  SAFE_ESTUARY_DEPTH_M,
  analyzeTideHour,
  fetchPelabuhanratuTide,
  formatMeter,
  getFallbackTideDays,
  type TideForecastDataset,
} from "@/lib/tide-data";

interface TideForecastCardProps {
  compact?: boolean;
  externalHour?: number;
  embedded?: boolean;
}

export function TideForecastCard({
  compact = false,
  externalHour,
  embedded = false,
}: TideForecastCardProps) {
  const gradId = useId();
  const [dataset, setDataset] = useState<TideForecastDataset>(() => ({
    days: getFallbackTideDays(),
    source: "fallback",
    checkedAtWib: "Contoh pola",
  }));
  const [dayIdx, setDayIdx] = useState<0 | 1>(0);
  const [hourChoice, setHourChoice] = useState<{
    ext: number | undefined;
    hour: number;
  }>({
    ext: externalHour,
    hour:
      typeof externalHour === "number" && !Number.isNaN(externalHour)
        ? Math.max(0, Math.min(23, Math.round(externalHour)))
        : 5,
  });
  const [loading, setLoading] = useState(false);
  const [waveOverrideM, setWaveOverrideM] = useState<number | null>(null);

  const selectedHour =
    hourChoice.ext === externalHour
      ? hourChoice.hour
      : typeof externalHour === "number" && !Number.isNaN(externalHour)
        ? Math.max(0, Math.min(23, Math.round(externalHour)))
        : 5;

  const setSelectedHour = (next: number) => {
    setHourChoice({
      ext: externalHour,
      hour: Math.max(0, Math.min(23, Math.round(next))),
    });
  };

  const loadLiveTide = async () => {
    setLoading(true);
    const next = await fetchPelabuhanratuTide();
    setDataset(next);
    setLoading(false);
  };

  useEffect(() => {
    let mounted = true;
    fetchPelabuhanratuTide().then((next) => {
      if (mounted) setDataset(next);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const hours = dataset.days[dayIdx];
  const analysis = useMemo(
    () => analyzeTideHour(hours, selectedHour),
    [hours, selectedHour],
  );
  const effectiveWaveM = waveOverrideM ?? analysis.current.waveM;
  const waveSimulated = waveOverrideM !== null;

  // Konfigurasi grafik Chart.js 24 jam (klik titik jam untuk pindah waktu)
  const tideChartConfig = useMemo<ChartConfiguration<"line">>(
    () => ({
      type: "line",
      data: {
        labels: hours.map((pt) => pt.timeLabel),
        datasets: [
          {
            label: "Tinggi Air Muara",
            data: hours.map((pt) => pt.depthM),
            borderColor: "#1f3c8f",
            backgroundColor: "rgba(14, 165, 233, 0.2)",
            borderWidth: 2.6,
            fill: true,
            tension: 0.35,
            pointRadius: hours.map((pt) => (pt.hour === selectedHour ? 7 : 3)),
            pointHoverRadius: 7,
            pointBackgroundColor: hours.map((pt) =>
              pt.hour === selectedHour
                ? "#ff6d00"
                : pt.depthM >= SAFE_ESTUARY_DEPTH_M
                  ? "#1f3c8f"
                  : "#0284c7",
            ),
            pointBorderColor: "#ffffff",
            pointBorderWidth: hours.map((pt) => (pt.hour === selectedHour ? 2.5 : 1.2)),
          },
          {
            label: `Batas Aman (${formatMeter(SAFE_ESTUARY_DEPTH_M)})`,
            data: hours.map(() => SAFE_ESTUARY_DEPTH_M),
            borderColor: "#059669",
            borderWidth: 1.5,
            borderDash: [5, 5],
            pointRadius: 0,
            fill: false,
          },
        ],
      },
      options: {
        onClick: (_event, elements) => {
          const hit = elements[0];
          if (!hit) return;
          const pt = hours[hit.index];
          if (pt) setSelectedHour(pt.hour);
        },
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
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
              maxTicksLimit: 8,
              font: { size: 11, weight: 600 },
              color: (ctx) =>
                ctx.index === selectedHour ? "#ff6d00" : "#64748b",
            },
          },
          y: {
            min: 0.3,
            max: 1.85,
            grid: { color: "#dbe3f0" },
            ticks: {
              stepSize: 0.5,
              font: { size: 11 },
              callback: (val) => `${Number(val).toFixed(1)}m`,
            },
          },
        },
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [hours, selectedHour],
  );

  const statusTone =
    analysis.estuaryStatus === "aman"
      ? "bg-safe-50 text-safe-700 border-emerald-200/80"
      : analysis.estuaryStatus === "hati-hati"
        ? "bg-warn-50 text-amber-900 border-amber-200"
        : "bg-danger-50 text-danger-500 border-rose-200";

  const selectCurrentJakartaHour = () => {
    const h = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        hour12: false,
      }).format(new Date()),
    );
    setDayIdx(0);
    setSelectedHour(Number.isNaN(h) ? 12 : Math.max(0, Math.min(23, h)));
  };

  const outerClass = embedded
    ? ""
    : `rounded-3xl border border-slate-200/90 bg-white shadow-sm shadow-slate-900/5 ${
        compact ? "p-5 sm:p-6" : "p-5 sm:p-7"
      }`;

  return (
    <section aria-labelledby={embedded ? undefined : "tide-title"} className={outerClass}>
      {/* Header Pasang Surut Ringkas */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Pasang Surut Muara
          </p>

          {!embedded && (
            <h2
              id="tide-title"
              className="mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl"
            >
              Cek Jam Air Pasang &amp; Surut Muara
            </h2>
          )}
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Geser jam untuk memastikan kedalaman alur muara aman agar perahu tidak kandas.
          </p>
        </div>

        {/* Status Live + Pilih Hari + Refresh Live */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              dataset.source === "open-meteo"
                ? "bg-safe-50 text-safe-700"
                : "bg-slate-100 text-slate-600"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                dataset.source === "open-meteo" ? "bg-safe-700" : "bg-slate-400"
              }`}
              aria-hidden
            />
            {dataset.source === "open-meteo"
              ? `Live Open-Meteo (${dataset.checkedAtWib})`
              : "Pola Contoh"}
          </span>

          <div
            role="tablist"
            aria-label="Pilih hari prakiraan pasang surut"
            className="inline-flex rounded-xl bg-slate-100 p-1"
          >
            {(["Hari Ini", "Besok"] as const).map((label, idx) => {
              const active = dayIdx === idx;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setDayIdx(idx as 0 | 1)}
                  className={`relative rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-white text-navy-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2.5 bottom-0.5 border-b-2 border-navy-700"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadLiveTide}
            disabled={loading}
            aria-label="Perbarui data pasang surut"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="size-3.5" aria-hidden />
            )}
            <span>{loading ? "Memuat..." : "Perbarui"}</span>
          </button>
        </div>
      </div>

      {/* Layout 2 Kolom di Desktop (Visual Muara di Kiri + Kurva & Slider di Kanan) */}
      <div
        className={`mt-4 grid gap-4 ${
          compact ? "grid-cols-1" : "lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch"
        }`}
      >
        {/* KIRI: Visual Kapal & Ringkasan Kondisi Muara */}
        <div className="flex flex-col justify-between gap-3">
          <TideHarborCanvas
            hour={analysis.current.hour}
            depthM={analysis.current.depthM}
            waveM={effectiveWaveM}
            trend={analysis.trend}
            estuaryStatus={analysis.estuaryStatus}
            compact={compact}
            waveSimulated={waveSimulated}
          />

          {/* Ringkasan 2 Kartu Simetris */}
          <div className="grid gap-2.5 sm:grid-cols-[1.15fr_0.85fr]">
            <div className={`rounded-2xl border px-4 py-3 ${statusTone}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Clock3 className="size-3.5" aria-hidden />
                  Pukul {analysis.current.timeLabel} WIB ·{" "}
                  <strong>{formatMeter(analysis.current.depthM)}</strong>
                </span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-bold">
                  {analysis.trend.includes("Naik") || analysis.trend.includes("Puncak") ? (
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  ) : (
                    <ArrowDownRight className="size-3.5" aria-hidden />
                  )}
                  {analysis.trend}
                </span>
              </div>
              <p className="mt-1 flex items-start gap-1.5 text-xs font-semibold leading-snug">
                <Anchor className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <span>{analysis.estuaryMessage}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-3.5 py-3 text-xs">
              <div>
                <span className="block text-[11px] font-medium text-slate-500">
                  Pasang Tertinggi
                </span>
                <strong className="mt-0.5 block text-sm font-extrabold text-navy-900">
                  {analysis.highest.timeLabel}
                </strong>
                <span className="text-xs font-bold text-safe-700">
                  {formatMeter(analysis.highest.depthM)}
                </span>
              </div>
              <div className="border-l border-slate-200 pl-3">
                <span className="block text-[11px] font-medium text-slate-500">
                  Surut Terendah
                </span>
                <strong className="mt-0.5 block text-sm font-extrabold text-slate-800">
                  {analysis.lowest.timeLabel}
                </strong>
                <span className="text-xs font-bold text-amber-700">
                  {formatMeter(analysis.lowest.depthM)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* KANAN: Kurva 24 Jam + Slider Jam + Kontrol Ombak Ringkas */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-[#f7faff] p-3.5 sm:p-4">
          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-bold text-navy-900">
                Kurva 24 Jam (klik titik jam)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-safe-700">
                <span className="h-0.5 w-3 border-t-2 border-dashed border-emerald-600" aria-hidden />
                Aman &ge; {formatMeter(SAFE_ESTUARY_DEPTH_M)}
              </span>
            </div>

            <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-950 px-2.5 py-0.5 font-bold text-white">
                {analysis.current.timeLabel} WIB · {formatMeter(analysis.current.depthM)}
              </span>
              <span className="text-slate-500">Klik grafik untuk pilih jam</span>
            </div>

            <ChartJsCanvas
              config={tideChartConfig}
              ariaLabel="Grafik pasang surut air laut 24 jam Teluk Pelabuhanratu"
              className={compact ? "h-40 w-full cursor-pointer" : "h-52 w-full cursor-pointer"}
            />
          </div>

          <div className="space-y-2.5 border-t border-slate-200/70 pt-3">
            {/* Slider + Pintasan Jam */}
            <div className="flex items-center gap-3">
              <label
                htmlFor={`tide-slider-${gradId}`}
                className="shrink-0 text-xs font-bold text-slate-700"
              >
                Jam:
              </label>
              <input
                id={`tide-slider-${gradId}`}
                type="range"
                min={0}
                max={23}
                step={1}
                value={selectedHour}
                aria-valuetext={`${analysis.current.timeLabel} WIB, tinggi air ${formatMeter(analysis.current.depthM)}`}
                onChange={(e) => setSelectedHour(Number(e.target.value))}
                className="jn-range flex-1"
                style={{ "--slider-progress": `${(selectedHour / 23) * 100}%` } as CSSProperties}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 shadow-2xs ring-1 ring-slate-200/80">
                {[
                  { label: "05:00", hour: 5 },
                  { label: "12:00", hour: 12 },
                  { label: "Puncak", hour: analysis.highest.hour },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => setSelectedHour(btn.hour)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      selectedHour === btn.hour
                        ? "bg-navy-800 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={selectCurrentJakartaHour}
                  className="rounded-lg px-2.5 py-1 text-xs font-bold text-navy-700 transition hover:bg-navy-50"
                >
                  Sekarang
                </button>
              </div>

              {/* Simulasi Ombak Ringkas */}
              <div
                className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shadow-2xs ring-1 ring-slate-200/80"
                role="group"
                aria-label="Uji kondisi ombak di animasi"
              >
                {[
                  { label: "Asli", val: null },
                  { label: "Tenang", val: 0.4 },
                  { label: "Tinggi", val: 2.0 },
                ].map((opt) => {
                  const active = waveOverrideM === opt.val;
                  return (
                    <button
                      key={opt.val === null ? "live" : String(opt.val)}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWaveOverrideM(opt.val)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        active
                          ? opt.val !== null && opt.val >= 1.6
                            ? "bg-amber-500 text-[#0e1636]"
                            : "bg-navy-800 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
