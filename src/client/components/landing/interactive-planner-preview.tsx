"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CloudLightning,
  Compass,
  Fish,
  Fuel,
  Loader2,
  Minus,
  Plus,
  Snowflake,
  Waves,
  Wind,
} from "lucide-react";
import { CartoonZoneMap } from "@/client/components/map/cartoon-zone-map";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";
import { formatRupiah, formatWave, type WaveStatus } from "@/client/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

type LabTab = "zone" | "tide";

const statusBadge: Record<WaveStatus, { label: string; badge: string; dot: string }> = {
  aman: { label: "Aman", badge: "bg-safe-50 text-safe-700", dot: "bg-safe-700" },
  waspada: { label: "Hati-hati", badge: "bg-warn-50 text-amber-800", dot: "bg-amber-600" },
  bahaya: { label: "Bahaya", badge: "bg-danger-50 text-danger-500", dot: "bg-danger-500" },
};

function AnimatedRupiah({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    prevRef.current = value;
    if (start === end) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      const raf = requestAnimationFrame(() => setDisplay(end));
      return () => cancelAnimationFrame(raf);
    }

    let raf = 0;
    const duration = 360;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{formatRupiah(display)}</span>;
}

export function InteractivePlannerPreview() {
  const [activeTab, setActiveTab] = useState<LabTab>("zone");

  const {
    fuelLiters,
    setFuelLiters,
    iceKg,
    setIceKg,
    stormMode,
    setStormMode,
    setSelectedZoneId,
    evaluations,
    picked,
    active,
    wasRerouted,
    traceStep,
  } = useLandingDemo();

  const activeBadge = statusBadge[active.result.waveStatus];
  const totalCapital = active.result.fuelCost + active.result.iceCost;
  const reachPct = Math.min(100, Math.max(18, Math.round((active.result.maxRadiusKm / 64) * 100)));

  const isPresetAman = fuelLiters === 40 && iceKg === 50 && !stormMode && picked.zone.id === "B";
  const isPresetHemat = fuelLiters === 25 && iceKg === 35 && !stormMode;
  const isPresetBadai = stormMode;

  const applyPreset = (preset: "aman" | "hemat" | "badai") => {
    if (preset === "aman") {
      setStormMode(false);
      setFuelLiters(40);
      setIceKg(50);
      setSelectedZoneId("B");
      return;
    }
    if (preset === "hemat") {
      setStormMode(false);
      setFuelLiters(25);
      setIceKg(35);
      setSelectedZoneId("B"); // Sengaja pilih B agar user melihat batas jangkauan solar otomatis
      return;
    }
    setStormMode(true);
    setFuelLiters(60);
    setIceKg(60);
    setSelectedZoneId("C"); // Sengaja pilih C agar user melihat proteksi badai otomatis
  };

  let rerouteNotice: string | null = null;
  if (wasRerouted) {
    if (!picked.result.reachable) {
      rerouteNotice = `Dialihkan ke ${active.zone.code}: jarak ${picked.zone.code} (${picked.zone.distanceKm} km) melebihi batas solar (${active.result.maxRadiusKm} km).`;
    } else if (picked.result.blockedByDanger) {
      rerouteNotice = `Dialihkan ke ${active.zone.code}: ombak ${picked.zone.code} terlalu tinggi (${formatWave(picked.result.waveM)}).`;
    }
  } else if (stormMode) {
    rerouteNotice = `Badai aktif di Zona C (2,3 m) — hanya zona aman & terjangkau solar yang disarankan.`;
  }

  return (
    <section
      id="simulasi"
      aria-labelledby="sim-title"
      className="jn-scroll-reveal scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7"
    >
      {/* Header Lab Interaktif + 2 Tab Fokus */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Coba Langsung · Simulasi Interaktif
          </p>
          <h2
            id="sim-title"
            className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            {activeTab === "zone"
              ? "Atur Solar & Es, Lihat Zona Aman & Untung"
              : "Cek Jam Air Pasang & Surut Muara"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {activeTab === "zone"
              ? "Geser slider di kiri, peta & hitungan untung di kanan langsung bergerak otomatis."
              : "Geser jam untuk melihat kapal naik-turun mengikuti kedalaman air muara."}
          </p>
        </div>

        {/* Tablist 1 Baris dengan Indikator Non-Warna */}
        <div
          role="tablist"
          aria-label="Pilih mode simulasi pra-melaut"
          className="inline-flex w-full overflow-x-auto rounded-2xl bg-slate-100 p-1 sm:w-auto"
        >
          <button
            type="button"
            id="tab-zone-sim"
            role="tab"
            aria-selected={activeTab === "zone"}
            onClick={() => setActiveTab("zone")}
            className={`relative inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
              activeTab === "zone"
                ? "bg-white text-navy-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Compass className="size-4 shrink-0" aria-hidden />
            <span>1. Simulasi Zona &amp; Untung</span>
            {activeTab === "zone" && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 bottom-0.5 border-b-[3px] border-navy-700"
              />
            )}
          </button>

          <button
            type="button"
            id="tab-tide-sim"
            role="tab"
            aria-selected={activeTab === "tide"}
            onClick={() => setActiveTab("tide")}
            className={`relative inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
              activeTab === "tide"
                ? "bg-white text-navy-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Waves className="size-4 shrink-0" aria-hidden />
            <span>2. Cek Pasang Surut Muara</span>
            {activeTab === "tide" && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 bottom-0.5 border-b-[3px] border-navy-700"
              />
            )}
          </button>
        </div>
      </div>

      {/* PANEL 1: SIMULASI ZONA & KEUNTUNGAN */}
      <div
        role="tabpanel"
        aria-labelledby="tab-zone-sim"
        hidden={activeTab !== "zone"}
        className="pt-5"
      >
        {/* Skenario Cepat Sekali Klik agar User Langsung Paham */}
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5">
          <span className="text-xs font-bold text-slate-600">Coba skenario cepat:</span>
          <button
            type="button"
            aria-pressed={isPresetAman}
            onClick={() => applyPreset("aman")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition ${
              isPresetAman
                ? "bg-safe-700 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-safe-50 hover:text-safe-700"
            }`}
          >
            <CheckCircle2 className="size-3.5" aria-hidden />
            Aman (Rekomendasi)
          </button>
          <button
            type="button"
            aria-pressed={isPresetHemat}
            onClick={() => applyPreset("hemat")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition ${
              isPresetHemat
                ? "bg-navy-800 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-navy-50 hover:text-navy-800"
            }`}
          >
            <Fuel className="size-3.5" aria-hidden />
            Solar Hemat (25 L)
          </button>
          <button
            type="button"
            aria-pressed={isPresetBadai}
            onClick={() => applyPreset("badai")}
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold transition ${
              isPresetBadai
                ? "bg-danger-500 text-white shadow-2xs"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-danger-50 hover:text-danger-500"
            }`}
          >
            <CloudLightning className="size-3.5" aria-hidden />
            Simulasi Badai!
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[0.95fr_1.15fr_1fr]">
          {/* LANGKAH 1: INPUT MODAL + VISUAL JANGKAUAN SOLAR */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-navy-800 text-xs font-extrabold text-white">
                    1
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Atur Modal Melaut</h3>
                </div>
                <span className="text-xs font-bold text-navy-700">KM Bahari 02</span>
              </div>

              <HybridSliderControl
                id="sim-fuel-slider"
                icon={<Fuel className="size-4 text-navy-700" aria-hidden />}
                label="Bahan Bakar (Solar)"
                value={fuelLiters}
                unit="Liter"
                min={20}
                max={80}
                step={5}
                sublabel={`Biaya ${formatRupiah(active.result.fuelCost)} · Jangkauan ~${active.result.maxRadiusKm} km`}
                onChange={setFuelLiters}
              />

              {/* Visual Bar Jarak Tempuh Solar Bergerak */}
              <div className="rounded-xl border border-sky-200/70 bg-white px-3.5 py-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-600">Jangkauan Solar di Peta</span>
                  <span className="font-extrabold text-navy-800">{active.result.maxRadiusKm} km</span>
                </div>
                <div className="relative mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-sky-500 to-navy-700 transition-all duration-300"
                    style={{ width: `${reachPct}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10.5px] font-semibold text-slate-400">
                  <span>Zona A (12km)</span>
                  <span>Zona B (24km)</span>
                  <span>Zona C (38km)</span>
                </div>
              </div>

              <HybridSliderControl
                id="sim-ice-slider"
                icon={<Snowflake className="size-4 text-sky-600" aria-hidden />}
                label="Es Batu"
                value={iceKg}
                unit="Kg"
                min={25}
                max={100}
                step={5}
                sublabel={`Biaya ${formatRupiah(active.result.iceCost)} · Muat ~${active.result.catchKg} kg ikan`}
                onChange={setIceKg}
              />

              {/* Switch Cuaca Buruk */}
              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-3">
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <CloudLightning
                      className={`size-4 ${stormMode ? "text-danger-500 animate-pulse" : "text-slate-500"}`}
                      aria-hidden
                    />
                    Simulasi Cuaca Buruk
                  </span>
                  <p
                    className={`mt-0.5 text-xs font-medium ${
                      stormMode ? "text-danger-500" : "text-safe-700"
                    }`}
                  >
                    {stormMode
                      ? "Badai aktif · Zona C (2,3 m) diblokir"
                      : "Normal · Ombak terpantau aman"}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={stormMode}
                  aria-label="Toggle Simulasi Cuaca Buruk"
                  onClick={() => setStormMode((v) => !v)}
                  className={`relative inline-flex h-7 w-14 shrink-0 items-center rounded-full border p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                    stormMode
                      ? "border-danger-500 bg-danger-500"
                      : "border-slate-300 bg-slate-200"
                  }`}
                >
                  <span
                    className={`inline-grid h-5.5 w-7 place-items-center rounded-full bg-white text-[10px] font-extrabold shadow-xs transition-transform ${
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
              <span className="font-semibold text-slate-600">Total Modal</span>
              <strong className="text-sm font-extrabold text-navy-900">
                <AnimatedRupiah value={totalCapital} />
              </strong>
            </div>
          </div>

          {/* LANGKAH 2: PETA ZONA + PILIHAN CEPAT */}
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid size-6 place-items-center rounded-full bg-navy-800 text-xs font-extrabold text-white">
                  2
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">Pilih Zona Tangkap</h3>
              </div>

              <div
                className="inline-flex rounded-xl bg-slate-100 p-1"
                role="group"
                aria-label="Pilih zona cepat"
              >
                {evaluations.map((item) => {
                  const isActive = item.zone.id === active.zone.id;
                  const disabled = item.result.blockedByDanger || !item.result.reachable;
                  return (
                    <button
                      key={item.zone.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedZoneId(item.zone.id)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                        isActive
                          ? "bg-navy-800 text-white shadow-2xs"
                          : disabled
                            ? "cursor-not-allowed text-slate-400 line-through"
                            : "text-slate-700 hover:bg-white"
                      }`}
                    >
                      {item.zone.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <CartoonZoneMap
              evaluations={evaluations}
              activeZoneId={active.zone.id}
              maxRadiusKm={active.result.maxRadiusKm}
              stormMode={stormMode}
              onSelectZone={setSelectedZoneId}
              titleBadge="Teluk Pelabuhanratu"
              className="min-h-[340px] flex-1"
            />
          </div>

          {/* LANGKAH 3: HASIL REKOMENDASI ZONA (ANGKA ROLLING OTOMATIS) */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-safe-700 text-xs font-extrabold text-white">
                    3
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900">Perkiraan Hasil</h3>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${activeBadge.badge}`}
                >
                  <span className={`size-2 rounded-full ${activeBadge.dot}`} aria-hidden />
                  {formatWave(active.result.waveM)} {activeBadge.label}
                </span>
              </div>

              {rerouteNotice && (
                <div
                  role="status"
                  className="jn-anim-enter mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-warn-50 px-3 py-2 text-xs font-semibold leading-snug text-amber-950"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden />
                  <span>{rerouteNotice}</span>
                </div>
              )}

              <div className="mt-3">
                <p className="text-xs font-medium text-slate-500">Lokasi disarankan:</p>
                <p className="mt-0.5 text-lg font-extrabold leading-tight text-slate-900">
                  {active.zone.name} ({active.zone.code})
                </p>
              </div>

              {/* Box Estimasi Untung Bersih dengan angka rolling live + rincian transparan */}
              <div className="mt-3 rounded-2xl border border-emerald-200/80 bg-safe-50 p-4 transition-colors duration-200">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-xs font-bold text-safe-700">
                      Perkiraan Untung Bersih
                    </span>
                    <span className="block text-[11px] text-safe-700/85">
                      Sudah dipotong solar &amp; es
                    </span>
                  </div>
                  <span
                    className={`text-2xl font-extrabold tracking-tight ${
                      active.result.netProfit >= 0 ? "text-safe-700" : "text-danger-500"
                    }`}
                  >
                    <AnimatedRupiah value={active.result.netProfit} />
                  </span>
                </div>

                <dl className="mt-3 space-y-1 border-t border-emerald-200/70 pt-2.5 text-[11.5px]">
                  <div className="flex items-center justify-between text-slate-700">
                    <dt>Hasil jual ({active.result.catchKg} kg)</dt>
                    <dd className="font-bold tabular-nums text-slate-900">
                      {formatRupiah(active.result.grossIncome)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <dt>Biaya solar + es</dt>
                    <dd className="font-semibold tabular-nums text-slate-700">
                      − {formatRupiah(totalCapital)}
                    </dd>
                  </div>
                </dl>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                  <dt className="flex items-center gap-1 font-medium text-slate-500">
                    <Fish className="size-3.5 text-navy-600" aria-hidden /> Target &amp; Harga TPI
                  </dt>
                  <dd className="mt-1 font-extrabold text-slate-900">
                    {active.zone.fish.join(" & ")}
                  </dd>
                  <dd className="font-semibold text-safe-700">
                    {formatRupiah(active.zone.tpiPricePerKg)}/kg (~{active.result.catchKg} kg)
                  </dd>
                </div>
                <div className="rounded-xl bg-slate-50 px-3 py-2.5">
                  <dt className="flex items-center gap-1 font-medium text-slate-500">
                    <Wind className="size-3.5 text-navy-600" aria-hidden /> Angin &amp; Jarak
                  </dt>
                  <dd className="mt-1 font-extrabold text-slate-900">
                    {active.result.windKnot} knot · {active.zone.distanceKm} km
                  </dd>
                  <dd className="inline-flex items-center gap-1 font-semibold text-navy-700">
                    <CheckCircle2 className="size-3.5 text-safe-700" aria-hidden />
                    Masuk jangkauan solar
                  </dd>
                </div>
              </dl>

              <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                {traceStep < 4 ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin text-navy-700" aria-hidden />
                    Menghitung ulang rute &amp; estimasi untung...
                  </>
                ) : (
                  <>
                    <span className="size-2 rounded-full bg-amber-500 animate-pulse" aria-hidden />
                    Menunggu persetujuan nakhoda sebelum dikirim ke Posko
                  </>
                )}
              </p>
            </div>

            <Link
              href="/perencana"
              className="group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-md shadow-orange-500/25 transition hover:brightness-105"
            >
              <span>Lanjut Setujui di Perencana</span>
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
        </div>
      </div>

      {/* PANEL 2: PASANG SURUT MUARA */}
      <div
        role="tabpanel"
        aria-labelledby="tab-tide-sim"
        hidden={activeTab !== "tide"}
        className="pt-5"
      >
        <TideForecastCard embedded />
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
        <span className="text-sm font-extrabold tabular-nums text-navy-900">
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

      <p className="mt-1 text-xs font-medium text-slate-500">{sublabel}</p>
    </div>
  );
}
