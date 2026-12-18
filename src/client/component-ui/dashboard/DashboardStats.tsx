"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  CloudRain,
  Square,
  Volume2,
} from "lucide-react";
import { useChecklist } from "@/client/component-client/ChecklistProvider";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/lib/demo-data";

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

  const isStorm = stormMode || recommended.result.waveStatus !== "aman";

  return (
    <section
      aria-label="Keputusan melaut hari ini"
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7"
    >
      {/* Baris Atas Bersih: Status + 2 Kontrol */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-extrabold ${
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSpeak}
            aria-pressed={isSpeaking}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
              isSpeaking
                ? "border-navy-700 bg-navy-800 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {isSpeaking ? (
              <Square className="size-3.5 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="size-4 text-[#ff6d00]" aria-hidden="true" />
            )}
            <span>{isSpeaking ? "Stop" : "Dengar Suara"}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stormMode}
            onClick={onToggleStorm}
            className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition ${
              stormMode
                ? "border-amber-400 bg-warn-50 text-amber-950"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <CloudRain className="size-3.5" aria-hidden="true" />
            <span>{stormMode ? "Cuaca Buruk: ON" : "Tes Cuaca Buruk"}</span>
          </button>
        </div>
      </div>

      {/* Isi Utama: Tipografi Bersih Tanpa Kotak Bersarang */}
      <div className="mt-5 grid gap-6 lg:grid-cols-[1.2fr_0.85fr] lg:items-end">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {isStorm ? "Tujuan paling aman:" : "Tujuan terbaik hari ini:"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {recommended.zone.code} — {recommended.zone.name}
          </h2>

          {/* 4 Angka Utama dengan Pemisah Tipis (Tenang & Mudah Dipindai) */}
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs font-medium text-slate-500">Ombak</dt>
              <dd className="mt-0.5 text-base font-extrabold text-slate-900">
                {formatWave(recommended.result.waveM)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">Air Muara</dt>
              <dd className="mt-0.5 flex items-baseline gap-1.5">
                <span
                  className={`text-base font-extrabold ${
                    estuaryOk ? "text-slate-900" : "text-amber-700"
                  }`}
                >
                  {estuaryDepthText}
                </span>
                <button
                  type="button"
                  onClick={onOpenTide}
                  className="text-xs font-bold text-navy-700 underline-offset-2 hover:underline"
                >
                  Grafik
                </button>
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">Target Ikan</dt>
              <dd className="mt-0.5 truncate text-base font-extrabold text-slate-900">
                {recommended.zone.fish[0]}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-slate-500">Bekal Kapal</dt>
              <dd className="mt-0.5">
                <Link
                  href="/supplies-checklist"
                  className="text-base font-extrabold text-navy-700 underline-offset-2 hover:underline"
                >
                  {readyCount}/{totalChecklist} siap →
                </Link>
              </dd>
            </div>
          </dl>
        </div>

        {/* Sisi Kanan: Perkiraan Untung + 2 Tombol Besar */}
        <div className="border-t border-slate-100 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <p className="text-xs font-semibold text-slate-500">
            Perkiraan untung bersih (setelah solar &amp; es)
          </p>
          <p className="mt-0.5 text-3xl font-extrabold tracking-tight text-safe-700">
            <AnimatedRupiah value={recommended.result.netProfit} />
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <Link
              href="/planner"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105"
            >
              <span>Mulai Berangkat</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onToggleCheckIn}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                tripCheckedIn
                  ? "border-safe-700 bg-safe-700 text-white hover:opacity-95"
                  : "border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
              }`}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>{tripCheckedIn ? "Sudah Pulang ✓" : "Lapor Pulang"}</span>
            </button>
          </div>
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
