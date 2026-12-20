"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Fish,
  Square,
  Volume2,
  Waves,
} from "lucide-react";
import { useChecklist } from "@/client/checklist-provider";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";

export interface ZoneSummaryItem {
  zone: DemoZone;
  result: {
    reachable: boolean;
    maxRadiusKm: number;
    waveM: number;
    windKnot: number;
    waveStatus: WaveStatus;
    catchKg: number;
    grossIncome: number;
    fuelCost: number;
    iceCost: number;
    netProfit: number;
    blockedByDanger: boolean;
  };
}

interface DashboardStatsProps {
  stormMode: boolean;
  onToggleStorm: () => void;
  recommended: ZoneSummaryItem;
  isSpeaking: boolean;
  onToggleSpeak: () => void;
  speechMessage: string | null;
  tripCheckedIn: boolean;
  onToggleCheckIn: () => void;
  estuaryDepthText: string;
  estuaryOk: boolean;
  onOpenTide: () => void;
}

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
    const duration = 340;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="tabular-nums">{formatRupiah(display)}</span>;
}

export default function DashboardStats({
  stormMode,
  onToggleStorm,
  recommended,
  isSpeaking,
  onToggleSpeak,
  speechMessage,
  tripCheckedIn,
  onToggleCheckIn,
  estuaryDepthText,
  estuaryOk,
  onOpenTide,
}: DashboardStatsProps) {
  const { checkedItems } = useChecklist();
  const totalChecklist = checkedItems.length;
  const readyCount = checkedItems.filter(Boolean).length;
  const missingCount = Math.max(0, totalChecklist - readyCount);
  const totalCapital = recommended.result.fuelCost + recommended.result.iceCost;

  const isStorm = stormMode || recommended.result.waveStatus !== "aman";

  return (
    <section
      aria-label="Keputusan melaut hari ini"
      className={`rounded-3xl border bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-6 lg:p-7 ${
        isStorm ? "border-amber-300/90" : "border-slate-200/90"
      }`}
    >
      {/* Baris Atas Bersih: Status + 2 Kontrol Ramah HP */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <span
          className={`inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
            isStorm ? "bg-warn-50 text-amber-950" : "bg-safe-50 text-safe-700"
          }`}
        >
          <span
            className={`size-2 rounded-full animate-pulse ${
              isStorm ? "bg-amber-500" : "bg-safe-700"
            }`}
            aria-hidden="true"
          />
          {isStorm ? "Ombak Besar · Pilih Zona Dekat" : "Aman Melaut Hari Ini"}
        </span>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            onClick={onToggleSpeak}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-[11.5px] font-bold transition sm:px-3 sm:text-xs ${
              isSpeaking
                ? "border-navy-700 bg-navy-800 text-white"
                : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
          >
            {isSpeaking ? (
              <Square className="size-3.5 shrink-0 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="size-4 shrink-0 text-[#ff6d00]" aria-hidden="true" />
            )}
            <span>{isSpeaking ? "Stop Suara" : "Dengar Suara"}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stormMode}
            onClick={onToggleStorm}
            className={`inline-flex min-h-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 text-[11.5px] font-bold transition sm:px-3 sm:text-xs ${
              stormMode
                ? "border-amber-400 bg-warn-50 text-amber-950"
                : "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
            }`}
          >
            <CloudRain className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{stormMode ? "Ombak: Aktif" : "Ombak Besar"}</span>
          </button>
        </div>
      </div>

      {/* Isi Utama: Tipografi Besar, Ramah Mata & Langsung Paham */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.85fr] lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            {isStorm ? "Tujuan paling aman sekarang:" : "Rekomendasi terbaik hari ini:"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
            {recommended.zone.code} — {recommended.zone.name}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {isStorm
              ? `Ombak di Zona C tinggi. Sebaiknya pindah aman ke ${recommended.zone.code} (${recommended.zone.distanceKm} km dari dermaga).`
              : `Ombak terpantau tenang dan hasil jual ${recommended.zone.fish[0]} sedang bagus. Siapkan bekal lalu tekan Mulai Berangkat.`}
          </p>

          {/* 4 Angka Utama dengan Keterangan Bahasa Sehari-hari */}
          <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Waves className="size-3.5 text-sky-600" aria-hidden="true" />
                Ombak
              </dt>
              <dd className="mt-1 text-base font-extrabold text-slate-900">
                {formatWave(recommended.result.waveM)}
              </dd>
              <dd className="text-[11px] font-semibold text-safe-700">
                {recommended.result.waveStatus === "aman" ? "Tenang" : "Hati-hati"}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Waves className="size-3.5 text-navy-600" aria-hidden="true" />
                Air Muara
              </dt>
              <dd
                className={`mt-1 text-base font-extrabold ${
                  estuaryOk ? "text-slate-900" : "text-amber-700"
                }`}
              >
                {estuaryDepthText}
              </dd>
              <dd>
                <button
                  type="button"
                  onClick={onOpenTide}
                  className="text-[11px] font-bold text-navy-700 underline-offset-2 hover:underline"
                >
                  {estuaryOk ? "Aman · Grafik →" : "Dangkal · Grafik →"}
                </button>
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3">
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Fish className="size-3.5 text-amber-600" aria-hidden="true" />
                Target Ikan
              </dt>
              <dd className="mt-1 truncate text-base font-extrabold text-slate-900">
                {recommended.zone.fish[0]}
              </dd>
              <dd className="truncate text-[11px] font-semibold text-slate-600">
                {formatRupiah(recommended.zone.tpiPricePerKg)}/kg
              </dd>
            </div>

            <Link
              href="/supplies-checklist"
              className={`rounded-2xl border p-3 transition hover:-translate-y-0.5 ${
                missingCount > 0
                  ? "border-amber-200 bg-warn-50/70 hover:bg-warn-50"
                  : "border-emerald-200 bg-safe-50/70 hover:bg-safe-50"
              }`}
            >
              <dt className="flex items-center gap-1 text-[11px] font-bold text-slate-600">
                <ClipboardCheck
                  className={`size-3.5 ${missingCount > 0 ? "text-amber-700" : "text-safe-700"}`}
                  aria-hidden="true"
                />
                Bekal Kapal
              </dt>
              <dd className="mt-1 text-base font-extrabold text-slate-900">
                {readyCount}/{totalChecklist} siap
              </dd>
              <dd
                className={`text-[11px] font-bold ${
                  missingCount > 0 ? "text-amber-800" : "text-safe-700"
                }`}
              >
                {missingCount > 0 ? `Kurang ${missingCount} item →` : "Lengkap ✓"}
              </dd>
            </Link>
          </dl>
        </div>

        {/* Sisi Kanan: Kotak Untung Jelas + 2 Tombol Besar Ramah Jempol */}
        <div className="rounded-2xl border border-emerald-200/80 bg-safe-50/65 p-4 sm:p-5">
          <p className="text-xs font-bold text-safe-700">
            Perkiraan untung bersih hari ini
          </p>
          <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-safe-700 sm:text-[34px]">
            <AnimatedRupiah value={recommended.result.netProfit} />
          </p>
          <p className="mt-1 text-[11.5px] font-semibold text-slate-600">
            Jual {formatRupiah(recommended.result.grossIncome)} − solar &amp; es{" "}
            {formatRupiah(totalCapital)}
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <Link
              href="/perencana"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-md shadow-orange-500/25 transition hover:brightness-105 active:scale-[0.99]"
            >
              <span>Mulai Berangkat</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onToggleCheckIn}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition active:scale-[0.99] ${
                tripCheckedIn
                  ? "border-safe-700 bg-safe-700 text-white hover:opacity-95"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
              }`}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>{tripCheckedIn ? "Sudah Pulang ✓" : "Lapor Pulang"}</span>
            </button>
          </div>
          {tripCheckedIn && (
            <p className="jn-anim-enter mt-2.5 text-center text-xs font-bold text-safe-700">
              Status pulang tercatat. Ketuk lagi jika ingin membatalkan.
            </p>
          )}
        </div>
      </div>

      {speechMessage && (
        <p
          role="status"
          className="jn-anim-enter mt-4 inline-flex items-center gap-2 rounded-xl bg-navy-50 px-3.5 py-2 text-xs font-semibold text-navy-800"
        >
          <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
          {speechMessage}
        </p>
      )}
    </section>
  );
}
