"use client";

import { useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import {
  Anchor,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Loader2,
  RefreshCw,
  Waves,
} from "lucide-react";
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
}

export function TideForecastCard({
  compact = false,
  externalHour,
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

  // Hitung koordinat grafik SVG 24 jam
  const chartW = 680;
  const chartH = compact ? 150 : 185;
  const padL = 36;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const minScale = 0.3;
  const maxScale = 1.85;
  const xFor = (h: number) => padL + (h / 23) * plotW;
  const yFor = (depth: number) => {
    const clamped = Math.max(minScale, Math.min(maxScale, depth));
    const ratio = (clamped - minScale) / (maxScale - minScale);
    return padT + plotH - ratio * plotH;
  };

  const linePoints = hours.map((pt) => `${xFor(pt.hour).toFixed(1)},${yFor(pt.depthM).toFixed(1)}`).join(" ");
  const areaPoints = `${xFor(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${linePoints} ${xFor(23).toFixed(1)},${(padT + plotH).toFixed(1)}`;
  const selX = xFor(analysis.current.hour);
  const selY = yFor(analysis.current.depthM);

  const statusTone =
    analysis.estuaryStatus === "aman"
      ? "bg-safe-50 text-safe-700 border-emerald-200/80"
      : analysis.estuaryStatus === "hati-hati"
        ? "bg-warn-50 text-amber-800 border-amber-200"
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

  return (
    <section
      aria-labelledby="tide-title"
      className={`rounded-3xl border border-slate-200 bg-white shadow-sm shadow-slate-900/5 ${
        compact ? "rounded-2xl border-navy-100/90 p-4" : "p-5 sm:p-7"
      }`}
    >
      {/* Header Pasang Surut */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-sky-800">
              <Waves className="size-3.5" aria-hidden />
              Pasang Surut Air Laut · Teluk Pelabuhanratu
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${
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
                ? `Data Live Open-Meteo (${dataset.checkedAtWib})`
                : "Pola Contoh Pelabuhanratu"}
            </span>
          </div>

          <h2
            id="tide-title"
            className={`mt-2 font-extrabold tracking-tight text-slate-900 ${
              compact ? "text-lg sm:text-xl" : "text-xl sm:text-2xl"
            }`}
          >
            Cek Jam Air Pasang &amp; Surut Muara
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
            Geser atau klik grafik untuk mengecek kedalaman air di muara supaya perahu tidak kandas
            saat berangkat dan bersandar.
          </p>
        </div>

        {/* Pilih Hari + Refresh Live */}
        <div className="flex flex-wrap items-center gap-2">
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
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-white text-navy-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={loadLiveTide}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-100 disabled:opacity-60"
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

      {/* Ringkasan Kondisi Jam Terpilih */}
      {compact ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${statusTone}`}>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Anchor className="size-3.5 shrink-0" aria-hidden />
              <span>{analysis.estuaryMessage}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-2 text-xs">
            <div>
              <span className="block text-[10px] font-semibold text-slate-500">Pasang Tertinggi</span>
              <strong className="text-xs font-extrabold text-navy-800">
                {analysis.highest.timeLabel} ({formatMeter(analysis.highest.depthM)})
              </strong>
            </div>
            <div className="border-l border-slate-200 pl-2.5">
              <span className="block text-[10px] font-semibold text-slate-500">Surut Terendah</span>
              <strong className="text-xs font-extrabold text-amber-700">
                {analysis.lowest.timeLabel} ({formatMeter(analysis.lowest.depthM)})
              </strong>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Clock3 className="size-3.5 text-navy-700" aria-hidden />
                Pukul {analysis.current.timeLabel} WIB
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-0.5 text-[10.5px] font-bold text-navy-700">
                {analysis.trend.includes("Naik") || analysis.trend.includes("Puncak") ? (
                  <ArrowUpRight className="size-3" aria-hidden />
                ) : (
                  <ArrowDownRight className="size-3" aria-hidden />
                )}
                {analysis.trend}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-navy-900">
                {formatMeter(analysis.current.depthM)}
              </span>
              <span
                className={`text-[11px] font-semibold ${
                  effectiveWaveM >= 1.6 ? "text-amber-700" : "text-slate-500"
                }`}
              >
                (Ombak {effectiveWaveM.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m
                {waveSimulated ? " · Simulasi" : ""})
              </span>
            </div>
          </div>

          <div className={`rounded-2xl border px-4 py-3 ${statusTone}`}>
            <span className="flex items-center gap-1.5 text-xs font-bold">
              <Anchor className="size-3.5" aria-hidden />
              Kondisi Alur Muara
            </span>
            <p className="mt-1 text-xs font-semibold leading-snug sm:text-[13px]">
              {analysis.estuaryMessage}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 px-3.5 py-3 text-xs">
            <div>
              <span className="block text-[10.5px] font-semibold text-slate-500">
                Pasang Tertinggi
              </span>
              <strong className="mt-0.5 block text-sm font-extrabold text-navy-800">
                {analysis.highest.timeLabel}
              </strong>
              <span className="text-[11px] font-semibold text-safe-700">
                {formatMeter(analysis.highest.depthM)}
              </span>
            </div>
            <div className="border-l border-slate-200 pl-3">
              <span className="block text-[10.5px] font-semibold text-slate-500">
                Surut Terendah
              </span>
              <strong className="mt-0.5 block text-sm font-extrabold text-slate-800">
                {analysis.lowest.timeLabel}
              </strong>
              <span className="text-[11px] font-semibold text-amber-700">
                {formatMeter(analysis.lowest.depthM)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Animasi Kapal & Tinggi Permukaan Air Muara Real-Time */}
      <div className="mt-4">
        <TideHarborCanvas
          hour={analysis.current.hour}
          depthM={analysis.current.depthM}
          waveM={effectiveWaveM}
          trend={analysis.trend}
          estuaryStatus={analysis.estuaryStatus}
          compact={compact}
          waveSimulated={waveSimulated}
        />
      </div>

      {/* Grafik Kurva Pasang Surut 24 Jam Interaktif */}
      <div className="mt-3 rounded-2xl border border-slate-200/80 bg-[#f7faff] p-3 sm:p-4">
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span className="font-semibold text-navy-800">
            Kurva Ketinggian Air 24 Jam (klik titik jam mana saja)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t-2 border-dashed border-emerald-600" aria-hidden />
            Batas aman muara ({formatMeter(SAFE_ESTUARY_DEPTH_M)})
          </span>
        </div>

        <svg
          viewBox={`0 0 ${chartW} ${chartH}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Grafik pasang surut air laut 24 jam Teluk Pelabuhanratu"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#1f3c8f" stopOpacity="0.04" />
            </linearGradient>
          </defs>

          {/* Garis referensi vertikal & label meter */}
          {[0.5, 1.0, 1.5].map((mVal) => {
            const y = yFor(mVal);
            return (
              <g key={mVal}>
                <line
                  x1={padL}
                  y1={y}
                  x2={chartW - padR}
                  y2={y}
                  stroke={mVal === SAFE_ESTUARY_DEPTH_M ? "#059669" : "#dbe3f0"}
                  strokeWidth={mVal === SAFE_ESTUARY_DEPTH_M ? 1.5 : 1}
                  strokeDasharray={mVal === SAFE_ESTUARY_DEPTH_M ? "5 5" : undefined}
                />
                <text
                  x={padL - 6}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight={mVal === SAFE_ESTUARY_DEPTH_M ? "700" : "500"}
                  fill={mVal === SAFE_ESTUARY_DEPTH_M ? "#047857" : "#64748b"}
                >
                  {mVal.toFixed(1)}m
                </text>
              </g>
            );
          })}

          {/* Area & Kurva Pasang Surut */}
          <polygon points={areaPoints} fill={`url(#${gradId})`} />
          <polyline
            fill="none"
            stroke="#1f3c8f"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={linePoints}
          />

          {/* Garis penunjuk jam aktif */}
          <line
            x1={selX}
            y1={padT}
            x2={selX}
            y2={padT + plotH}
            stroke="#ff6d00"
            strokeWidth="1.6"
            strokeDasharray="3 3"
          />

          {/* Label jam sumbu X setiap 3 jam */}
          {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
            <text
              key={h}
              x={xFor(h)}
              y={chartH - 5}
              textAnchor="middle"
              fontSize="10"
              fontWeight={h === selectedHour ? "800" : "600"}
              fill={h === selectedHour ? "#ff6d00" : "#64748b"}
            >
              {String(h).padStart(2, "0")}:00
            </text>
          ))}

          {/* Titik jam interaktif */}
          {hours.map((pt) => {
            const x = xFor(pt.hour);
            const y = yFor(pt.depthM);
            const active = pt.hour === selectedHour;
            return (
              <g
                key={pt.hour}
                onClick={() => setSelectedHour(pt.hour)}
                className="cursor-pointer"
              >
                <circle cx={x} cy={y} r={11} fill="transparent" />
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 6 : 3}
                  fill={active ? "#ff6d00" : pt.depthM >= SAFE_ESTUARY_DEPTH_M ? "#1f3c8f" : "#0284c7"}
                  stroke="#ffffff"
                  strokeWidth={active ? 2.2 : 1.2}
                />
              </g>
            );
          })}

          {/* Pill tinggi air tepat di atas titik aktif */}
          <g transform={`translate(${Math.max(padL + 40, Math.min(chartW - padR - 40, selX))}, ${Math.max(15, selY - 17)})`}>
            <rect
              x="-38"
              y="-12"
              width="76"
              height="18"
              rx="9"
              fill="#0e1636"
            />
            <text
              x="0"
              y="0.5"
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#ffffff"
            >
              {analysis.current.timeLabel} · {formatMeter(analysis.current.depthM)}
            </text>
          </g>
        </svg>

        {/* Slider & Pintasan Jam */}
        <div className="mt-2 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-3">
            <label htmlFor={`tide-slider-${gradId}`} className="shrink-0 text-xs font-bold text-slate-700">
              Pilih Jam:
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

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedHour(5)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                selectedHour === 5
                  ? "border-navy-700 bg-navy-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              05:00 Berangkat
            </button>
            <button
              type="button"
              onClick={() => setSelectedHour(12)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                selectedHour === 12
                  ? "border-navy-700 bg-navy-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              12:00 Pulang
            </button>
            <button
              type="button"
              onClick={() => setSelectedHour(analysis.highest.hour)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                selectedHour === analysis.highest.hour
                  ? "border-navy-700 bg-navy-700 text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              Pasang Tertinggi
            </button>
            <button
              type="button"
              onClick={selectCurrentJakartaHour}
              className="rounded-lg border border-navy-200 bg-navy-50 px-2.5 py-1 text-[11px] font-bold text-navy-800 transition hover:bg-navy-100"
            >
              Jam Sekarang
            </button>
          </div>
        </div>

        {/* Uji tinggi ombak pada animasi kapal */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2.5">
          <span className="text-[11px] font-semibold text-slate-600">
            Kondisi Ombak di Animasi:
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih kondisi ombak di animasi">
            {[
              { label: `Data Asli (${analysis.current.waveM.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m)`, val: null },
              { label: "Tenang 0,4 m", val: 0.4 },
              { label: "Sedang 1,0 m", val: 1.0 },
              { label: "Tinggi 2,0 m", val: 2.0 },
            ].map((opt) => {
              const active = waveOverrideM === opt.val;
              return (
                <button
                  key={opt.val === null ? "live" : String(opt.val)}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setWaveOverrideM(opt.val)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? opt.val !== null && opt.val >= 1.6
                        ? "border-amber-600 bg-amber-600 text-white"
                        : "border-navy-700 bg-navy-700 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
