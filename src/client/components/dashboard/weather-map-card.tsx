"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Fish,
  Navigation,
  Wind,
} from "lucide-react";
import { CartoonZoneMap } from "@/client/components/map/cartoon-zone-map";
import type { ZoneSummaryItem } from "@/client/components/dashboard/dashboard-stats";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";

interface WeatherMapCardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  onSelectZone: (id: DemoZone["id"]) => void;
  stormMode: boolean;
  onToggleStorm?: () => void;
  isFallback?: boolean;
  isSimulated?: boolean;
}

const DOT_TONE: Record<WaveStatus, string> = {
  aman: "bg-safe-700",
  waspada: "bg-amber-500",
  bahaya: "bg-danger-500",
};

export default function WeatherMapCard({
  evaluations,
  activeZoneId,
  onSelectZone,
  stormMode,
  isFallback = false,
  isSimulated = false,
}: WeatherMapCardProps) {
  const selected =
    evaluations.find((e) => e.zone.id === activeZoneId) ?? evaluations[1];
  const safeFallback =
    evaluations.find((e) => e.result.waveStatus === "aman") ?? evaluations[0];

  const orderedZones = [
    evaluations.find((e) => e.zone.id === "B"),
    evaluations.find((e) => e.zone.id === "A"),
    evaluations.find((e) => e.zone.id === "C"),
  ].filter((item): item is ZoneSummaryItem => Boolean(item));

  const mapItems = evaluations.map(({ zone, result }) => ({
    zone,
    result: {
      reachable: result.reachable,
      maxRadiusKm: result.maxRadiusKm,
      waveM: result.waveM,
      windKnot: result.windKnot,
      waveStatus: result.waveStatus,
      blockedByDanger: result.blockedByDanger,
    },
  }));

  return (
    <section
      id="peta-zona"
      aria-labelledby="map-card-title"
      className="flex min-w-0 scroll-mt-4 flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="map-card-title" className="text-lg font-extrabold text-slate-900 sm:text-xl">
            Peta Zona Tangkap
          </h2>
          <p className="text-xs text-slate-500">
            Ketuk zona di bawah atau langsung di peta
          </p>
        </div>
        {(isFallback || isSimulated) && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-800">
            <AlertTriangle className="size-3" aria-hidden="true" />
            {isSimulated ? "Data Simulasi" : "Data Fallback"}
          </span>
        )}
      </div>

      {/* Segmented Pill Selector 3 Zona Sejajar dengan Label Aman/Bahaya */}
      <div
        className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1"
        role="group"
        aria-label="Pilih zona melaut"
      >
        {orderedZones.map(({ zone, result }) => {
          const active = zone.id === activeZoneId;
          const blocked = result.blockedByDanger;
          const statusWord =
            result.waveStatus === "aman"
              ? "Aman"
              : result.waveStatus === "waspada"
                ? "Waspada"
                : "Bahaya";
          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectZone(zone.id)}
              className={`relative min-h-12 rounded-xl px-2 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-700 sm:px-2.5 ${
                active
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center justify-between gap-1 text-xs font-extrabold">
                <span>{zone.code}</span>
                <span
                  className={`size-2 shrink-0 rounded-full ${DOT_TONE[result.waveStatus]}`}
                  aria-hidden="true"
                />
              </span>
              <span
                className={`mt-0.5 block truncate text-[11px] font-semibold ${
                  blocked ? "text-danger-500" : "text-slate-500"
                }`}
              >
                {statusWord} · {formatWave(result.waveM)}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 bottom-0.5 border-b-2 border-navy-700"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Peta Leaflet */}
      <div className="mt-3 flex-1">
        <CartoonZoneMap
          evaluations={mapItems}
          activeZoneId={activeZoneId}
          maxRadiusKm={64}
          stormMode={stormMode}
          onSelectZone={onSelectZone}
          compact
          titleBadge="Teluk Pelabuhanratu"
          className="min-h-60 rounded-2xl border border-slate-200/80 sm:min-h-72"
        />
      </div>

      {/* Ringkasan Zona Terpilih yang Mudah Dibaca di HP */}
      <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-slate-200/75 bg-slate-50/80 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <strong className="text-sm font-extrabold text-slate-900">
              {selected.zone.code} — {selected.zone.name}
            </strong>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                selected.result.blockedByDanger
                  ? "bg-danger-50 text-danger-500"
                  : selected.result.waveStatus === "waspada"
                    ? "bg-warn-50 text-amber-800"
                    : "bg-safe-50 text-safe-700"
              }`}
            >
              {selected.result.blockedByDanger
                ? "Hindari (ombak tinggi)"
                : selected.result.waveStatus === "waspada"
                  ? "Hati-hati"
                  : "Aman"}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Fish className="size-3.5 text-navy-600" aria-hidden="true" />
              {selected.zone.fish.join(" & ")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Navigation className="size-3.5 text-navy-600" aria-hidden="true" />
              {selected.zone.distanceKm} km
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="size-3.5 text-navy-600" aria-hidden="true" />
              Angin {selected.result.windKnot} knot
            </span>
            {!selected.result.blockedByDanger && (
              <span className="font-extrabold text-safe-700">
                Untung {formatRupiah(selected.result.netProfit)}
              </span>
            )}
          </div>
        </div>

        {selected.result.blockedByDanger ? (
          <button
            type="button"
            onClick={() => onSelectZone(safeFallback.zone.id)}
            className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-danger-500 px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-95 sm:w-auto"
          >
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Ke {safeFallback.zone.code} Aman
          </button>
        ) : (
          <Link
            href="/perencana"
            className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-extrabold text-navy-800 transition hover:bg-navy-50 sm:w-auto"
          >
            <span>Atur Solar &amp; Berangkat</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
