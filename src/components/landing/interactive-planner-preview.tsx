"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CloudLightning,
  Compass,
  Fish,
  Fuel,
  Loader2,
  Minus,
  Plus,
  Snowflake,
  Wind,
} from "lucide-react";
import { CartoonZoneMap } from "@/components/map/cartoon-zone-map";
import { formatRupiah, formatWave, type WaveStatus } from "@/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

const statusBadge: Record<WaveStatus, { label: string; badge: string; dot: string }> = {
  aman: { label: "Aman", badge: "bg-safe-50 text-safe-700", dot: "bg-safe-700" },
  waspada: { label: "Waspada", badge: "bg-warn-50 text-amber-800", dot: "bg-amber-600" },
  bahaya: { label: "Bahaya", badge: "bg-danger-50 text-danger-500", dot: "bg-danger-500" },
};

export function InteractivePlannerPreview() {
  const {
    fuelLiters,
    setFuelLiters,
    iceKg,
    setIceKg,
    stormMode,
    setStormMode,
    setSelectedZoneId,
    evaluations,
    active,
    traceStep,
  } = useLandingDemo();

  const activeBadge = statusBadge[active.result.waveStatus];
  const totalCapital = active.result.fuelCost + active.result.iceCost;

  return (
    <section
      id="simulasi"
      aria-labelledby="sim-title"
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7"
    >
      {/* Header Simulator */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
            <Bot className="size-3.5" aria-hidden />
            Simulasi Interaktif Pra-Melaut
          </span>
          <h2
            id="sim-title"
            className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Atur Modal, Lihat AI Memilih Zona Aman
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Geser bahan bakar, es batu, atau nyalakan simulasi badai untuk melihat hitungan untung bersih secara langsung.
          </p>
        </div>

        {/* Pill Cepat Simulasi Badai */}
        <button
          type="button"
          onClick={() => setStormMode((v) => !v)}
          aria-pressed={stormMode}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition active:scale-95 sm:text-sm ${
            stormMode
              ? "border-danger-500 bg-danger-500 text-white shadow-md shadow-danger-500/25"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-warn-50 hover:text-amber-800"
          }`}
        >
          <CloudLightning className="size-4 shrink-0" aria-hidden />
          <span>{stormMode ? "Badai Zona C Aktif" : "Uji Simulasi Badai"}</span>
        </button>
      </div>

      {/* Grid 3 Kolom: Input Slider Modal -> Peta Radar Kartun -> Hasil AI */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[0.95fr_1.15fr_1fr]">
        {/* 1. INPUT MODAL DENGAN SLIDER + STEPPER + TOGGLE BADAI */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
          <div className="space-y-3">
            <HybridSliderControl
              id="sim-fuel-slider"
              icon={<Fuel className="size-4 text-navy-700" aria-hidden />}
              label="Bahan Bakar"
              value={fuelLiters}
              unit="Liter"
              min={20}
              max={80}
              step={5}
              sublabel={`Estimasi Solar ${formatRupiah(active.result.fuelCost)} · Jangkauan ~${active.result.maxRadiusKm} km`}
              onChange={setFuelLiters}
            />

            <HybridSliderControl
              id="sim-ice-slider"
              icon={<Snowflake className="size-4 text-sky-600" aria-hidden />}
              label="Es Batu"
              value={iceKg}
              unit="Kg"
              min={25}
              max={100}
              step={5}
              sublabel={`Estimasi Es ${formatRupiah(active.result.iceCost)} · Segar ~${active.result.catchKg} kg`}
              onChange={setIceKg}
            />

            {/* Switch Cuaca Buruk / Badai */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3">
              <div className="min-w-0">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <CloudLightning
                    className={`size-3.5 ${stormMode ? "text-danger-500" : "text-slate-500"}`}
                    aria-hidden
                  />
                  Simulasi Badai / Cuaca Buruk
                </span>
                <p
                  className={`mt-0.5 text-[11px] font-medium ${
                    stormMode ? "text-danger-500" : "text-safe-700"
                  }`}
                >
                  {stormMode
                    ? "Waspada · Ombak Zona C 2,3 m"
                    : "Aman · Tidak Ada Badai"}
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={stormMode}
                aria-label="Toggle Simulasi Badai Cuaca Buruk"
                onClick={() => setStormMode((v) => !v)}
                className={`relative inline-flex h-7 w-14 shrink-0 items-center rounded-full border p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                  stormMode
                    ? "border-danger-500 bg-danger-500"
                    : "border-slate-300 bg-slate-200"
                }`}
              >
                <span
                  className={`inline-grid h-5.5 w-7 place-items-center rounded-full bg-white text-[9.5px] font-extrabold shadow-xs transition-transform ${
                    stormMode
                      ? "translate-x-5.5 text-danger-500"
                      : "translate-x-0 text-slate-700"
                  }`}
                >
                  {stormMode ? "ON" : "OFF"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-navy-100 bg-white px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-slate-600">
              Modal Awal: <strong className="text-navy-900">{formatRupiah(totalCapital)}</strong>
            </span>
            <span className="font-bold text-navy-700">KM Bahari 02</span>
          </div>
        </div>

        {/* 2. PETA GLOBAL LEAFLET RADAR GAYA KARTUN */}
        <CartoonZoneMap
          evaluations={evaluations}
          activeZoneId={active.zone.id}
          maxRadiusKm={active.result.maxRadiusKm}
          stormMode={stormMode}
          onSelectZone={setSelectedZoneId}
          titleBadge="Radar Teluk Pelabuhanratu"
          className="min-h-[360px]"
        />

        {/* 3. HASIL REKOMENDASI ZONA + TRACE AI */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-navy-700">
                  Rekomendasi Zona:
                </p>
                <p className="mt-0.5 text-base font-extrabold leading-tight text-slate-900">
                  {active.zone.name} ({active.zone.code})
                </p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${activeBadge.badge}`}
              >
                <span className={`size-2 rounded-full ${activeBadge.dot}`} aria-hidden />
                {formatWave(active.result.waveM)} {activeBadge.label}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Fish className="size-3.5 text-navy-600" aria-hidden /> Target &amp; TPI
                </span>
                <p className="mt-0.5 text-xs font-extrabold text-slate-900">
                  {active.zone.fish.join(" & ")}
                </p>
                <p className="text-[11px] font-semibold text-safe-700">
                  {formatRupiah(active.zone.tpiPricePerKg)}/kg
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                <span className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <Wind className="size-3.5 text-navy-600" aria-hidden /> Cuaca &amp; Hasil
                </span>
                <p className="mt-0.5 text-xs font-extrabold text-slate-900">
                  Angin {active.result.windKnot} knot
                </p>
                <p className="text-[11px] text-slate-500">
                  Kotor {formatRupiah(active.result.grossIncome)}
                </p>
              </div>
            </div>

            {/* Box Estimasi Untung Bersih */}
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-200/70 bg-safe-50 px-4 py-3">
              <span className="text-xs font-bold text-safe-700">Estimasi Untung Bersih</span>
              <span
                className={`text-xl font-extrabold tracking-tight ${
                  active.result.netProfit >= 0 ? "text-safe-700" : "text-danger-500"
                }`}
              >
                {formatRupiah(active.result.netProfit)}
              </span>
            </div>

            {/* Indikator Ringkas AI + Jarak + Trace Status */}
            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-[11px]">
              <div>
                <p className="inline-flex items-center gap-1 font-bold text-navy-800">
                  <CheckCircle2 className="size-3.5 text-safe-700" aria-hidden />
                  AI Otomatis · Jarak {active.zone.distanceKm} km
                </p>
                <p className="mt-0.5 flex items-center gap-1 text-slate-500">
                  <Compass className="size-3 text-navy-500" aria-hidden />
                  {stormMode ? "Badai Zona C terhindar" : "Bebas risiko tinggi"}
                </p>
              </div>
              <div>
                <p className="font-bold text-slate-800">
                  {active.zone.fish.join(" & ")} (~{active.result.catchKg} kg)
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-navy-700">
                  {traceStep < 4 ? (
                    <>
                      <Loader2 className="size-3 animate-spin" aria-hidden />
                      Menghitung AI...
                    </>
                  ) : (
                    <>
                      <span className="size-2 rounded-full bg-amber-500" aria-hidden />
                      Siap Izin HITL
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>

          <Link
            href="/planner"
            className="group flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-md shadow-orange-500/25 transition hover:brightness-105"
          >
            <span>Setujui di Workspace Lengkap</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

function HybridSliderControl({
  id,
  icon,
  label,
  value,
  unit,
  min,
  max,
  step,
  sublabel,
  onChange,
}: {
  id: string;
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  step: number;
  sublabel: string;
  onChange: (next: number) => void;
}) {
  const progressPct = ((value - min) / (max - min)) * 100;

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-3.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          {icon}
          {label}
        </label>
        <span className="text-sm font-extrabold text-navy-900">
          {value} {unit}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - step))}
          disabled={value <= min}
          aria-label={`Kurangi ${label}`}
          className="grid size-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-50 text-slate-800 transition hover:bg-navy-50 hover:text-navy-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="size-3.5" strokeWidth={2.5} aria-hidden />
        </button>

        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${value} ${unit}`}
          onChange={(e) => onChange(Number(e.target.value))}
          className="jn-range flex-1"
          style={{ "--slider-progress": `${progressPct}%` } as CSSProperties}
        />

        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + step))}
          disabled={value >= max}
          aria-label={`Tambah ${label}`}
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-navy-700 text-white transition hover:bg-navy-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-3.5" strokeWidth={2.5} aria-hidden />
        </button>
      </div>

      <p className="mt-1 text-[11px] font-medium text-slate-500">{sublabel}</p>
    </div>
  );
}
