"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  CloudLightning,
  Fish,
  Fuel,
  Loader2,
  Minus,
  Plus,
  Snowflake,
  Wind,
} from "lucide-react";
import { CartoonZoneMap } from "@/client/components/map/cartoon-zone-map";
import {
  demoZones,
  evaluateZone,
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";

const statusBadge: Record<WaveStatus, { label: string; badge: string }> = {
  aman: { label: "Aman", badge: "bg-safe-50 text-safe-700" },
  waspada: { label: "Waspada", badge: "bg-warn-50 text-amber-700" },
  bahaya: { label: "Bahaya", badge: "bg-danger-50 text-danger-500" },
};

export function InteractivePlannerPreview() {
  const [fuelLiters, setFuelLiters] = useState(40);
  const [iceKg, setIceKg] = useState(50);
  const [stormMode, setStormMode] = useState(false);
  const [selectedZoneId, setSelectedZoneId] = useState<DemoZone["id"]>("B");
  const [tracePulseKey, setTracePulseKey] = useState(0);
  const [traceStep, setTraceStep] = useState(4);

  useEffect(() => {
    if (tracePulseKey === 0) return;
    const timers = [
      setTimeout(() => setTraceStep(1), 130),
      setTimeout(() => setTraceStep(2), 280),
      setTimeout(() => setTraceStep(3), 430),
      setTimeout(() => setTraceStep(4), 560),
    ];
    return () => timers.forEach(clearTimeout);
  }, [tracePulseKey]);

  const bumpTrace = () => {
    setTraceStep(0);
    setTracePulseKey((k) => k + 1);
  };

  const evaluations = demoZones.map((zone) => ({
    zone,
    result: evaluateZone(zone, fuelLiters, iceKg, stormMode),
  }));

  // Jika zona pilihan terkena bahaya atau kehabisan jangkauan BBM, AI otomatis sarankan zona aman terbaik
  const picked = evaluations.find((e) => e.zone.id === selectedZoneId) ?? evaluations[1];
  const recommended =
    evaluations
      .filter((e) => e.result.reachable && !e.result.blockedByDanger)
      .sort((a, b) => b.result.netProfit - a.result.netProfit)[0] ?? evaluations[0];

  const active =
    picked.result.blockedByDanger || !picked.result.reachable ? recommended : picked;

  const activeBadge = statusBadge[active.result.waveStatus];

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
            Ubah solar, es, atau nyalakan simulasi badai untuk melihat hitungan untung bersih secara langsung.
          </p>
        </div>

        {/* Tombol Simulasi Badai (sesuai fitur penjurian PDF) */}
        <button
          type="button"
          onClick={() => {
            setStormMode((v) => !v);
            bumpTrace();
          }}
          aria-pressed={stormMode}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold transition active:scale-95 sm:text-sm ${
            stormMode
              ? "border-danger-500 bg-danger-500 text-white shadow-md shadow-danger-500/25"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-300 hover:bg-warn-50 hover:text-amber-800"
          }`}
        >
          <CloudLightning className="size-4 shrink-0" aria-hidden />
          <span>{stormMode ? "Badai Zona C Aktif (Matikan)" : "Uji Simulasi Badai"}</span>
        </button>
      </div>

      {/* Grid 3 Kolom: Input Modal -> Peta Skematik Interaktif -> Hasil & Trace */}
      <div className="mt-6 grid gap-5 lg:grid-cols-[0.95fr_1.15fr_1fr]">
        {/* 1. INPUT MODAL RAMAH NELAYAN */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="space-y-4">
            <StepperControl
              icon={<Fuel className="size-4 text-navy-700" aria-hidden />}
              label="Solar Kapal"
              value={`${fuelLiters} Liter`}
              sublabel={`Jangkauan maks ~${active.result.maxRadiusKm} km · ${formatRupiah(active.result.fuelCost)}`}
              canMinus={fuelLiters > 20}
              canPlus={fuelLiters < 80}
              onMinus={() => {
                setFuelLiters((v) => Math.max(20, v - 10));
                bumpTrace();
              }}
              onPlus={() => {
                setFuelLiters((v) => Math.min(80, v + 10));
                bumpTrace();
              }}
            />

            <StepperControl
              icon={<Snowflake className="size-4 text-sky-600" aria-hidden />}
              label="Es Batu"
              value={`${iceKg} Kg`}
              sublabel={`Jaga kesegaran ikan · ${formatRupiah(active.result.iceCost)}`}
              canMinus={iceKg > 25}
              canPlus={iceKg < 100}
              onMinus={() => {
                setIceKg((v) => Math.max(25, v - 25));
                bumpTrace();
              }}
              onPlus={() => {
                setIceKg((v) => Math.min(100, v + 25));
                bumpTrace();
              }}
            />
          </div>

          <div className="rounded-xl border border-navy-100 bg-white px-3.5 py-2.5 text-xs text-slate-600">
            <span className="font-bold text-navy-700">KM Bahari 02</span> · Pelabuhanratu
            <span className="mt-0.5 block text-[11px] text-slate-500">
              AI otomatis hindari ombak &gt; 1,8 m &amp; zona di luar jangkauan solar.
            </span>
          </div>
        </div>

        {/* 2. PETA GLOBAL LEAFLET BERGAYA KARTUN */}
        <CartoonZoneMap
          evaluations={evaluations}
          activeZoneId={active.zone.id}
          maxRadiusKm={active.result.maxRadiusKm}
          stormMode={stormMode}
          onSelectZone={(zoneId) => {
            setSelectedZoneId(zoneId);
            bumpTrace();
          }}
        />

        {/* 3. HASIL KALKULASI + LIVE AGENT TRACE MINI */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-navy-700">
                  Rekomendasi AI · {active.zone.code}
                </p>
                <p className="text-base font-extrabold text-slate-900">{active.zone.name}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${activeBadge.badge}`}
              >
                {formatWave(active.result.waveM)} {activeBadge.label}
              </span>
            </div>

            {/* Target ikan & angin */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Fish className="size-3.5 text-navy-500" aria-hidden /> Target &amp; TPI
                </span>
                <p className="mt-0.5 text-xs font-bold text-slate-900">
                  {active.zone.fish.join(" & ")}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatRupiah(active.zone.tpiPricePerKg)}/kg
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 px-3 py-2">
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Wind className="size-3.5 text-navy-500" aria-hidden /> Perkiraan Hasil
                </span>
                <p className="mt-0.5 text-xs font-bold text-slate-900">
                  ~{active.result.catchKg} kg · {active.result.windKnot} knot
                </p>
                <p className="text-[11px] text-slate-500">
                  Kotor {formatRupiah(active.result.grossIncome)}
                </p>
              </div>
            </div>

            {/* Estimasi Untung Bersih */}
            <div className="mt-3 flex items-center justify-between rounded-xl bg-safe-50 px-3.5 py-2.5">
              <span className="text-xs font-bold text-safe-700">Estimasi Untung Bersih</span>
              <span
                className={`text-lg font-extrabold ${
                  active.result.netProfit >= 0 ? "text-safe-700" : "text-danger-500"
                }`}
              >
                {formatRupiah(active.result.netProfit)}
              </span>
            </div>

            {/* Mini Live Agent Trace (berjalan berurutan setiap input berubah) */}
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                  Live Agent Trace
                </p>
                <span className="text-[10px] font-semibold text-navy-600">
                  {traceStep < 4 ? "Memproses..." : "Siap Disetujui"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-semibold">
                <TraceBadge done={traceStep >= 1} active={traceStep === 0} label="Auto-Sync TPI" />
                <TraceBadge
                  done={traceStep >= 2}
                  active={traceStep === 1}
                  label={stormMode ? "Cek Badai 2,3m" : "Ombak Open-Meteo"}
                />
                <TraceBadge done={traceStep >= 3} active={traceStep === 2} label="Hitung Untung" />
                <span
                  className={`flex items-center gap-1 ${
                    traceStep >= 4 ? "text-amber-700" : "text-slate-400"
                  }`}
                >
                  <span
                    className={`size-2 shrink-0 rounded-full ${
                      traceStep >= 4 ? "animate-pulse bg-amber-500" : "bg-slate-300"
                    }`}
                  />
                  Tunggu Izin HITL
                </span>
              </div>
            </div>
          </div>

          <Link
            href="/perencana"
            className="group flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-sm font-bold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105"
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

function TraceBadge({
  done,
  active,
  label,
}: {
  done: boolean;
  active: boolean;
  label: string;
}) {
  return (
    <span
      className={`flex items-center gap-1 ${
        done ? "text-safe-700" : active ? "text-navy-700" : "text-slate-400"
      }`}
    >
      {done ? (
        <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
      ) : active ? (
        <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
      ) : (
        <span className="size-2 shrink-0 rounded-full bg-slate-300" />
      )}
      <span className="truncate">{label}</span>
    </span>
  );
}

function StepperControl({
  icon,
  label,
  value,
  sublabel,
  canMinus,
  canPlus,
  onMinus,
  onPlus,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel: string;
  canMinus: boolean;
  canPlus: boolean;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          {icon}
          {label}
        </span>
        <span className="text-sm font-extrabold text-navy-900">{value}</span>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onMinus}
          disabled={!canMinus}
          aria-label={`Kurangi ${label}`}
          className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-800 transition hover:bg-navy-50 hover:text-navy-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Minus className="size-4" strokeWidth={2.5} aria-hidden />
        </button>

        <p className="min-w-0 flex-1 text-center text-[11px] font-medium leading-snug text-slate-500">
          {sublabel}
        </p>

        <button
          type="button"
          onClick={onPlus}
          disabled={!canPlus}
          aria-label={`Tambah ${label}`}
          className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-700 text-white transition hover:bg-navy-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}
