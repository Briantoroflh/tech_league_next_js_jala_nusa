"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Fish,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  Waves,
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
}: DashboardStatsProps) {
  const { checkedItems } = useChecklist();
  const totalChecklist = checkedItems.length;
  const readyCount = checkedItems.filter(Boolean).length;
  const allReady = readyCount >= totalChecklist;

  const isStorm = stormMode || recommended.result.waveStatus !== "aman";

  return (
    <section
      aria-label="Ringkasan melaut hari ini"
      className={`rounded-3xl border bg-white p-4 shadow-xs sm:p-5 ${
        isStorm
          ? "border-amber-300 bg-linear-to-b from-amber-50/70 via-white to-white"
          : "border-emerald-200/90 bg-linear-to-b from-emerald-50/60 via-white to-white"
      }`}
    >
      {/* Baris Status + Alat Bantu Singkat */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
            isStorm
              ? "bg-amber-500 text-[#0e1636]"
              : "bg-emerald-600 text-white"
          }`}
        >
          {isStorm ? (
            <ShieldAlert className="size-4" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4" aria-hidden="true" />
          )}
          {isStorm ? "WASPADA · PILIH ZONA TERDEKAT" : "AMAN MELAUT HARI INI"}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSpeak}
            aria-pressed={isSpeaking}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              isSpeaking
                ? "border-navy-700 bg-navy-700 text-white"
                : "border-slate-200 bg-white text-navy-800 hover:bg-slate-50"
            }`}
          >
            {isSpeaking ? (
              <Square className="size-3 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
            )}
            <span>{isSpeaking ? "Stop" : "Dengar"}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stormMode}
            onClick={onToggleStorm}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              stormMode
                ? "border-amber-500 bg-amber-100 text-amber-900"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <CloudRain className="size-3.5" aria-hidden="true" />
            <span>{stormMode ? "Cuaca Buruk: On" : "Uji Cuaca"}</span>
          </button>
        </div>
      </div>

      {/* Inti Jawaban: Tujuan + Estimasi Hasil + 3 Info Singkat */}
      <div className="mt-3.5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-semibold text-slate-500">
            {isStorm ? "Saran aman saat ombak naik:" : "Saran terbaik untuk KM Bahari 02:"}
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
              {recommended.zone.code} ({recommended.zone.name})
            </h2>
            <span className="text-lg font-extrabold text-emerald-700 sm:text-xl">
              {formatRupiah(recommended.result.netProfit)}
              <span className="ml-1 text-xs font-medium text-slate-500">bersih</span>
            </span>
          </div>

          {/* 3 Mini-Tile Sejajar (Tetap 3 Kolom di HP agar Tidak Panjang) */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                <Waves className="size-3 text-navy-700" aria-hidden="true" />
                Ombak
              </span>
              <strong className="mt-0.5 block text-xs font-extrabold text-ink sm:text-sm">
                {formatWave(recommended.result.waveM)}
              </strong>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2">
              <span className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-500">
                <Fish className="size-3 text-navy-700" aria-hidden="true" />
                Ikan
              </span>
              <strong className="mt-0.5 block truncate text-xs font-extrabold text-ink sm:text-sm">
                {recommended.zone.fish[0]}
              </strong>
            </div>

            <Link
              href="/supplies-checklist"
              className={`rounded-xl border px-2.5 py-2 transition ${
                allReady
                  ? "border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50"
                  : "border-amber-200 bg-amber-50/70 hover:bg-amber-50"
              }`}
            >
              <span className="flex items-center gap-1 text-[10.5px] font-semibold text-slate-600">
                <ClipboardCheck className="size-3 text-navy-700" aria-hidden="true" />
                Bekal
              </span>
              <strong className="mt-0.5 block text-xs font-extrabold text-ink sm:text-sm">
                {readyCount}/{totalChecklist} siap
              </strong>
            </Link>
          </div>
        </div>

        {/* 2 Tombol Aksi Utama (Jelas & Tidak Redundan) */}
        <div className="flex flex-col gap-2 sm:flex-row lg:w-auto lg:flex-col xl:flex-row">
          <Link
            href="/planner"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-xs font-extrabold text-[#0e1636] shadow-xs transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:text-sm"
          >
            <span>Atur Solar &amp; Berangkat</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={onToggleCheckIn}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:text-sm ${
              tripCheckedIn
                ? "border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700"
                : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            <CheckCircle2 className="size-4" aria-hidden="true" />
            <span>
              {tripCheckedIn ? "Tiba Selamat di Dermaga ✓" : "Lapor Tiba di Dermaga"}
            </span>
          </button>
        </div>
      </div>

      {speechMessage && (
        <p
          role="status"
          className="mt-3 inline-flex items-center gap-2 rounded-xl border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-800"
        >
          <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
          {speechMessage}
        </p>
      )}
    </section>
  );
}
