"use client";

import {
  Anchor,
  ArrowDown,
  Compass,
  MapPin,
  Sailboat,
  Send,
  TrendingUp,
} from "lucide-react";
import { demoPlanPreview, formatRupiah, formatWave } from "@/client/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

export function PlanPreviewCard() {
  const { active } = useLandingDemo();
  const status = active.result.waveStatus;

  const badgeClass =
    status === "aman"
      ? "bg-safe-50 text-safe-700"
      : status === "waspada"
        ? "bg-warn-50 text-amber-800"
        : "bg-danger-50 text-danger-500";
  const dotClass =
    status === "aman"
      ? "bg-safe-700"
      : status === "waspada"
        ? "bg-amber-600"
        : "bg-danger-500";
  const statusText =
    status === "aman" ? "Aman" : status === "waspada" ? "Hati-hati" : "Bahaya";
  const totalModal = active.result.fuelCost + active.result.iceCost;

  return (
    <aside
      aria-label="Ringkasan perjalanan KM Bahari 02"
      className="rounded-3xl border border-white/85 bg-white/96 p-5 text-slate-900 shadow-2xl shadow-navy-950/30 backdrop-blur-xl sm:p-6"
    >
      {/* Header Kartu Bersih */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Contoh Rencana · KM Bahari 02
          </p>
          <p className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900">
            {active.zone.name} ({active.zone.code})
          </p>
          <p className="text-xs font-medium text-slate-500">
            Jarak {active.zone.distanceKm} km · Target {active.zone.fish.join(" & ")}
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badgeClass}`}
        >
          <span className={`size-2 rounded-full ${dotClass} animate-pulse`} aria-hidden />
          {formatWave(active.result.waveM)} · {statusText}
        </span>
      </div>

      {/* Jalur Pelayaran Bergerak (Visual Sekilas Langsung Paham) */}
      <div className="mt-4 rounded-2xl border border-sky-100 bg-linear-to-b from-sky-50/90 to-navy-50/60 px-4 py-4">
        <div className="relative flex items-center justify-between">
          {/* Garis rute putus-putus */}
          <div
            aria-hidden="true"
            className="absolute inset-x-7 top-4 border-t-2 border-dashed border-navy-300"
          />

          {/* Perahu berlayar otomatis di sepanjang rute */}
          <div
            aria-hidden="true"
            className="jn-anim-sail-route pointer-events-none absolute top-0.5 -translate-x-1/2"
          >
            <span className="jn-anim-bob grid size-7 place-items-center rounded-full bg-[#ff6d00] text-[#0e1636] shadow-md shadow-orange-500/30">
              <Sailboat className="size-4" />
            </span>
          </div>

          {/* Titik 1: Dermaga */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-navy-800 text-white shadow-xs">
              <Anchor className="size-3.5" aria-hidden />
            </span>
            <span className="mt-1.5 text-xs font-extrabold text-slate-900">Dermaga</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {demoPlanPreview.departure} WIB
            </span>
          </div>

          {/* Titik 2: Zona Tangkap */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="relative grid size-8 place-items-center rounded-full border-2 border-white bg-safe-700 text-white shadow-xs">
              <span
                className="jn-anim-radar absolute inset-0 rounded-full bg-emerald-400/45"
                aria-hidden
              />
              <Compass className="relative size-3.5" aria-hidden />
            </span>
            <span className="mt-1.5 text-xs font-extrabold text-safe-700">
              {active.zone.code}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              {active.zone.fish[0]}
            </span>
          </div>

          {/* Titik 3: Pulang Sandar */}
          <div className="relative z-10 flex flex-col items-center text-center">
            <span className="grid size-8 place-items-center rounded-full border-2 border-white bg-sky-600 text-white shadow-xs">
              <MapPin className="size-3.5" aria-hidden />
            </span>
            <span className="mt-1.5 text-xs font-extrabold text-slate-900">Sandar</span>
            <span className="text-[11px] font-semibold text-slate-500">
              {demoPlanPreview.returnEta} WIB
            </span>
          </div>
        </div>
      </div>

      {/* 3 Pilar Utama Sekilas (Bersih Tanpa Kotak Bersarang) */}
      <dl className="mt-4 grid grid-cols-3 gap-2.5 text-center">
        <div className="rounded-2xl bg-safe-50/85 px-2.5 py-3">
          <TrendingUp className="mx-auto size-4 text-safe-700" aria-hidden />
          <dt className="mt-1 text-[11px] font-semibold text-safe-700/85">Est. Untung</dt>
          <dd className="mt-0.5 text-xs font-extrabold tabular-nums text-safe-700 sm:text-sm">
            {formatRupiah(active.result.netProfit)}
          </dd>
        </div>

        <div className="rounded-2xl bg-sky-50/85 px-2.5 py-3">
          <Send className="mx-auto size-4 text-sky-700" aria-hidden />
          <dt className="mt-1 text-[11px] font-semibold text-sky-700/85">Modal Solar+Es</dt>
          <dd className="mt-0.5 text-xs font-extrabold tabular-nums text-slate-900 sm:text-sm">
            {formatRupiah(totalModal)}
          </dd>
        </div>

        <div className="rounded-2xl bg-amber-50/90 px-2.5 py-3">
          <MapPin className="mx-auto size-4 text-[#d95d00]" aria-hidden />
          <dt className="mt-1 text-[11px] font-semibold text-amber-800/85">Keamanan</dt>
          <dd className="mt-0.5 text-xs font-extrabold text-slate-900 sm:text-sm">
            Posko &amp; GPS
          </dd>
        </div>
      </dl>

      {/* CTA Langsung ke Simulasi */}
      <a
        href="#simulasi"
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-navy-800 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-navy-900"
      >
        <span>Ubah Modal &amp; Lihat Perubahannya</span>
        <ArrowDown className="size-4" aria-hidden />
      </a>
    </aside>
  );
}
