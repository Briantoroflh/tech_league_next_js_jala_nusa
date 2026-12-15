"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CloudRain,
  Compass,
  Fish,
  ShieldAlert,
  ShieldCheck,
  Square,
  Volume2,
  Wallet,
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
  onJumpToMap: () => void;
  tripCheckedIn: boolean;
}

export default function DashboardStats({
  stormMode,
  onToggleStorm,
  recommended,
  isSpeaking,
  onToggleSpeak,
  speechMessage,
  onJumpToMap,
  tripCheckedIn,
}: DashboardStatsProps) {
  const { checkedItems } = useChecklist();
  const totalChecklist = checkedItems.length;
  const readyCount = checkedItems.filter(Boolean).length;
  const remainingCount = Math.max(0, totalChecklist - readyCount);
  const allReady = remainingCount === 0;

  const isStorm = stormMode || recommended.result.waveStatus !== "aman";

  return (
    <section aria-label="Ringkasan keputusan melaut hari ini" className="space-y-3">
      {/* Banner Jawaban Utama untuk Nelayan (1 Pandangan Langsung Paham) */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-4 shadow-xs transition-colors sm:p-5 ${
          isStorm
            ? "border-amber-300 bg-linear-to-br from-amber-50 via-white to-orange-50/70"
            : "border-emerald-200 bg-linear-to-br from-emerald-50/90 via-white to-sky-50/60"
        }`}
      >
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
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
                {isStorm ? "CUACA AGAK KASAR · PILIH ZONA TERDEKAT" : "HARI INI AMAN MELAUT"}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full border border-navy-200/80 bg-white px-2.5 py-1 text-[11px] font-bold text-navy-800">
                Kapal KM Bahari 02 · {tripCheckedIn ? "Sudah Bersandar" : "Siap Jalan"}
              </span>
            </div>

            <h2 className="mt-2.5 text-lg font-extrabold leading-snug text-ink sm:text-xl">
              {isStorm ? (
                <>
                  Hindari laut lepas, pindah ke{" "}
                  <span className="text-navy-700">
                    {recommended.zone.code} ({recommended.zone.name})
                  </span>
                </>
              ) : (
                <>
                  Tujuan terbaik hari ini:{" "}
                  <span className="text-emerald-700">
                    {recommended.zone.code} ({recommended.zone.name})
                  </span>
                </>
              )}
            </h2>

            <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
              Ombak <strong className="text-ink">{formatWave(recommended.result.waveM)}</strong> · Target{" "}
              <strong className="text-ink">{recommended.zone.fish.join(" & ")}</strong> · Perkiraan untung bersih{" "}
              <strong className="text-emerald-700">
                {formatRupiah(recommended.result.netProfit)}
              </strong>{" "}
              (sudah dipotong solar &amp; es).
            </p>
          </div>

          {/* Kontrol Besar Mudah Diklik (Dengar Suara, Mode Cuaca, Atur Modal) */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleSpeak}
              aria-pressed={isSpeaking}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                isSpeaking
                  ? "border-navy-700 bg-navy-700 text-white"
                  : "border-navy-200 bg-white text-navy-800 hover:bg-navy-50"
              }`}
            >
              {isSpeaking ? (
                <Square className="size-4 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="size-4 text-[#ff6d00]" aria-hidden="true" />
              )}
              <span>{isSpeaking ? "Hentikan Suara" : "Dengarkan Info"}</span>
            </button>

            <button
              type="button"
              role="switch"
              aria-checked={stormMode}
              onClick={onToggleStorm}
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                stormMode
                  ? "border-amber-500 bg-amber-500 text-[#0e1636]"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <CloudRain className="size-4" aria-hidden="true" />
              <span>{stormMode ? "Cuaca Buruk: Aktif" : "Coba Cuaca Buruk"}</span>
            </button>

            <Link
              href="/planner"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2 text-xs font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:text-sm"
            >
              <span>Atur Modal &amp; Berangkat</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {speechMessage && (
          <p
            role="status"
            className="mt-2.5 inline-flex items-center gap-2 rounded-xl border border-navy-200 bg-white/90 px-3 py-1.5 text-xs font-semibold text-navy-800"
          >
            <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
            {speechMessage}
          </p>
        )}
      </div>

      {/* 4 Kartu Status Bahasa Sehari-hari (Semua Bisa Diklik, Bebas Istilah Rumit) */}
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={onJumpToMap}
          className="flex min-h-22 items-center gap-3 rounded-2xl border border-emerald-200/80 bg-white px-4 py-3 text-left shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-xl ${
              isStorm ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
            }`}
          >
            <Compass className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-500">Tujuan Paling Aman</p>
            <p className="text-lg font-extrabold leading-tight text-ink">
              {recommended.zone.code} · {formatWave(recommended.result.waveM)}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-700">
              Klik untuk lihat di peta →
            </p>
          </div>
        </button>

        <Link
          href="/planner"
          className="flex min-h-22 items-center gap-3 rounded-2xl border border-amber-200/80 bg-white px-4 py-3 shadow-xs transition hover:border-amber-300 hover:bg-orange-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-orange-100 text-[#c2410c]">
            <Wallet className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-500">Perkiraan Untung Bersih</p>
            <p className="text-lg font-extrabold leading-tight text-ink">
              {formatRupiah(recommended.result.netProfit)}
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-600">
              {recommended.zone.fish.join(" & ")} · Ubah solar →
            </p>
          </div>
        </Link>

        <Link
          href="/supplies-checklist"
          className="flex min-h-22 items-center gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3 shadow-xs transition hover:border-navy-200 hover:bg-navy-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <span
            className={`grid size-11 shrink-0 place-items-center rounded-xl ${
              allReady ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"
            }`}
          >
            {allReady ? (
              <CheckCircle2 className="size-6" aria-hidden="true" />
            ) : (
              <ClipboardCheck className="size-6" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-slate-500">Bekal &amp; Alat Kapal</p>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  allReady
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {allReady ? "Lengkap" : `Kurang ${remainingCount}`}
              </span>
            </div>
            <p className="text-lg font-extrabold leading-tight text-ink">
              {readyCount} dari {totalChecklist} Siap
            </p>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  allReady ? "bg-emerald-500" : "bg-navy-600"
                }`}
                style={{
                  width: `${Math.round((readyCount / Math.max(1, totalChecklist)) * 100)}%`,
                }}
              />
            </div>
          </div>
        </Link>

        <Link
          href="/riwayat"
          className="flex min-h-22 items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-xs transition hover:border-navy-200 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
            <Fish className="size-6" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-500">Catatan Hasil Bulan Ini</p>
            <p className="text-lg font-extrabold leading-tight text-ink">
              Rp 18,5 Juta
            </p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-emerald-700">
              24 kali melaut · 22x untung aman
            </p>
          </div>
        </Link>
      </div>
    </section>
  );
}
