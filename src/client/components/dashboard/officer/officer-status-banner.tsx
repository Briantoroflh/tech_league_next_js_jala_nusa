"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  Clock,
  Loader2,
  Radar,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ship,
} from "lucide-react";
import { formatWibTime } from "./officer-formatters";

export type OfficerBannerLevel = "aman" | "perhatian" | "darurat";

interface OfficerStatusBannerProps {
  level: OfficerBannerLevel;
  overdueCount: number;
  approachingEtaCount: number;
  portName: string;
  generatedAt: string | null;
  isRefreshing: boolean;
  isScanning: boolean;
  onRefresh: () => void;
  onScanWatchdog: () => void;
}

export function OfficerStatusBanner({
  level,
  overdueCount,
  approachingEtaCount,
  portName,
  generatedAt,
  isRefreshing,
  isScanning,
  onRefresh,
  onScanWatchdog,
}: OfficerStatusBannerProps) {
  const config =
    level === "darurat"
      ? {
          wrapper:
            "border-red-300 bg-gradient-to-r from-red-600 via-red-600 to-rose-700 text-white shadow-md shadow-red-900/15",
          pill: "bg-white/20 text-white",
          badgeText: "DARURAT",
          title: `Darurat: ${overdueCount} kapal melebihi estimasi kepulangan`,
          subtitle:
            approachingEtaCount > 0
              ? `Segera verifikasi kondisi kapal overdue. ${approachingEtaCount} kapal lain mendekati ETA (≤60 menit).`
              : "Segera verifikasi kondisi kapal overdue atau lakukan eskalasi SAR dari panel prioritas di bawah.",
          Icon: ShieldAlert,
        }
      : level === "perhatian"
        ? {
            wrapper:
              "border-amber-300 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-900/10",
            pill: "bg-white/20 text-white",
            badgeText: "PERHATIAN",
            title: `Perhatian: ${approachingEtaCount} kapal mendekati estimasi tiba`,
            subtitle:
              "Tidak ada kapal overdue. Pantau kapal yang dijadwalkan sandar dalam 60 menit ke depan.",
            Icon: AlertTriangle,
          }
        : {
            wrapper:
              "border-emerald-200 bg-gradient-to-r from-emerald-700 to-teal-700 text-white shadow-md shadow-emerald-900/10",
            pill: "bg-white/20 text-white",
            badgeText: "AMAN & TERKENDALI",
            title: "Aman & Terkendali — Seluruh armada sesuai jadwal",
            subtitle:
              "Tidak ada kapal overdue ataupun mendekati batas ETA. Watchdog aktif memantau keselamatan pelayaran.",
            Icon: ShieldCheck,
          };

  const StatusIcon = config.Icon;

  return (
    <section
      aria-label="Status keselamatan posko dermaga"
      className="space-y-3"
    >
      {/* Baris kontrol posko */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
            Dashboard Posko Dermaga
          </h2>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500">
            <span>Petugas Dermaga</span>
            <span aria-hidden="true">·</span>
            <span>{portName}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
              Diperbarui {generatedAt ? formatWibTime(generatedAt) : "memuat..."}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onScanWatchdog}
            disabled={isScanning}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-navy-800 disabled:opacity-60"
          >
            {isScanning ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Radar className="size-3.5" aria-hidden="true" />
            )}
            <span>{isScanning ? "Memindai..." : "Scan Watchdog"}</span>
          </button>

          <Link
            href="/profil-kapal"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3.5 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-100"
          >
            <Ship className="size-3.5" aria-hidden="true" />
            <span>Pengelolaan Kapal</span>
          </Link>
        </div>
      </div>

      {/* Banner status utama */}
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-4 ${config.wrapper}`}
      >
        <div className="flex items-start gap-3">
          <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
            <StatusIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider ${config.pill}`}
              >
                {config.badgeText}
              </span>
              <span className="text-[11px] font-semibold text-white/80">
                Pembaruan otomatis tiap 60 detik
              </span>
            </div>
            <p className="mt-1 text-sm font-extrabold leading-snug sm:text-base">
              {config.title}
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-white/90">
              {config.subtitle}
            </p>
          </div>
        </div>

        {level === "darurat" && (
          <a
            href="#officer-overdue-alerts"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-red-700 shadow-xs transition hover:bg-red-50"
          >
            <span>Lihat Alert</span>
            <ArrowDown className="size-3.5" aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}
