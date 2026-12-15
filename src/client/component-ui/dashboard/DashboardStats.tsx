"use client";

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

  const isStorm = stormMode || recommended.result.waveStatus !== "aman";

  return (
    <section
      aria-label="Ringkasan keputusan melaut hari ini"
      className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      {/* Baris Atas: Status Keamanan + Kontrol Cepat */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isStorm
                ? "bg-warn-50 text-amber-800"
                : "bg-safe-50 text-safe-700"
            }`}
          >
            <span
              className={`size-2 rounded-full ${
                isStorm ? "bg-amber-500" : "bg-safe-700"
              }`}
              aria-hidden="true"
            />
            {isStorm ? "Waspada Ombak · Pilih Zona Dekat" : "Aman Melaut Hari Ini"}
          </span>
          <span className="text-xs font-medium text-slate-400">
            KM Bahari 02 · Teluk Pelabuhanratu
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSpeak}
            aria-pressed={isSpeaking}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              isSpeaking
                ? "border-navy-700 bg-navy-700 text-white"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {isSpeaking ? (
              <Square className="size-3 fill-current" aria-hidden="true" />
            ) : (
              <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
            )}
            <span>{isSpeaking ? "Berhenti" : "Dengar"}</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={stormMode}
            onClick={onToggleStorm}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              stormMode
                ? "border-amber-300 bg-warn-50 text-amber-900"
                : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            <CloudRain className="size-3.5" aria-hidden="true" />
            <span>{stormMode ? "Cuaca Buruk: On" : "Uji Cuaca"}</span>
          </button>
        </div>
      </div>

      {/* Konten Utama 2 Kolom Seimbang */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.95fr] lg:items-center">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
            {isStorm ? "Rekomendasi Darurat" : "Rekomendasi Terbaik Hari Ini"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
            {recommended.zone.code} — {recommended.zone.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Jarak {recommended.zone.distanceKm} km dari dermaga · Angin {recommended.result.windKnot} knot
          </p>

          {/* 3 Kotak Angka Singkat dengan Desain Seragam */}
          <dl className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-slate-100 bg-slate-50/90 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Waves className="size-3.5 text-navy-500" aria-hidden="true" />
                Ombak
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 sm:text-base">
                {formatWave(recommended.result.waveM)}
              </dd>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/90 px-3 py-2.5">
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <Fish className="size-3.5 text-navy-500" aria-hidden="true" />
                Target Ikan
              </dt>
              <dd className="mt-1 truncate text-sm font-extrabold text-slate-900 sm:text-base">
                {recommended.zone.fish[0]}
              </dd>
            </div>

            <Link
              href="/supplies-checklist"
              className="rounded-2xl border border-slate-100 bg-slate-50/90 px-3 py-2.5 transition hover:border-navy-200 hover:bg-navy-50/50"
            >
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                <ClipboardCheck className="size-3.5 text-navy-500" aria-hidden="true" />
                Bekal
              </dt>
              <dd className="mt-1 text-sm font-extrabold text-slate-900 sm:text-base">
                {readyCount}/{totalChecklist} siap
              </dd>
            </Link>
          </dl>
        </div>

        {/* Panel Kanan: Estimasi Untung + 2 Tombol Utama */}
        <div className="rounded-2xl border border-slate-100 bg-slate-50/90 p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              Estimasi untung bersih
            </span>
            <span className="text-xs font-medium text-slate-400">
              sesudah solar &amp; es
            </span>
          </div>
          <p className="mt-1 text-3xl font-extrabold tracking-tight text-safe-700">
            {formatRupiah(recommended.result.netProfit)}
            <span className="ml-1.5 text-xs font-semibold text-slate-400">/ trip</span>
          </p>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <Link
              href="/planner"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-xs font-extrabold text-[#0e1636] shadow-xs transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:text-[13px]"
            >
              <span>Atur Modal &amp; Berangkat</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={onToggleCheckIn}
              className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:text-[13px] ${
                tripCheckedIn
                  ? "border-safe-700 bg-safe-700 text-white hover:opacity-95"
                  : "border-slate-200 bg-white text-slate-800 hover:bg-slate-100"
              }`}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>{tripCheckedIn ? "Sudah Tiba Aman ✓" : "Lapor Tiba Dermaga"}</span>
            </button>
          </div>
        </div>
      </div>

      {speechMessage && (
        <p
          role="status"
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-navy-100 bg-navy-50 px-3 py-2 text-xs font-semibold text-navy-800"
        >
          <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
          {speechMessage}
        </p>
      )}
    </section>
  );
}
