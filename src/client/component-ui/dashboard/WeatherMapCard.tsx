"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Fish,
  Navigation,
  Waves,
  Wind,
} from "lucide-react";
import { CartoonZoneMap } from "@/components/map/cartoon-zone-map";
import type { ZoneSummaryItem } from "@/client/component-ui/dashboard/DashboardStats";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/lib/demo-data";

interface WeatherMapCardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  onSelectZone: (id: DemoZone["id"]) => void;
  stormMode: boolean;
  onToggleStorm: () => void;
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
  onToggleStorm,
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
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
            Peta Cuaca Laut
          </p>
          <h2 id="map-card-title" className="mt-0.5 text-lg font-extrabold text-slate-900 sm:text-xl">
            Pilih Zona &amp; Cek Ombak
          </h2>
        </div>

        <div
          role="group"
          aria-label="Mode cuaca peta"
          className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold"
        >
          <button
            type="button"
            onClick={() => {
              if (stormMode) onToggleStorm();
            }}
            className={`rounded-lg px-2.5 py-1 transition ${
              !stormMode ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => {
              if (!stormMode) onToggleStorm();
            }}
            className={`rounded-lg px-2.5 py-1 transition ${
              stormMode ? "bg-white text-amber-800 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Ombak Besar
          </button>
        </div>
      </div>

      {/* Segmented Pill Selector 3 Zona Sejajar */}
      <div
        className="mt-4 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1"
        role="group"
        aria-label="Pilih zona melaut"
      >
        {orderedZones.map(({ zone, result }) => {
          const active = zone.id === activeZoneId;
          const blocked = result.blockedByDanger;
          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectZone(zone.id)}
              className={`rounded-xl px-2.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-700 ${
                active
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span className="flex items-center justify-between gap-1 text-xs font-extrabold">
                <span>{zone.code}</span>
                <span
                  className={`size-2 rounded-full ${DOT_TONE[result.waveStatus]}`}
                  aria-hidden="true"
                />
              </span>
              <span className="mt-0.5 block text-[11px] font-semibold text-slate-500">
                {blocked ? `Bahaya · ${formatWave(result.waveM)}` : formatWave(result.waveM)}
              </span>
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

      {/* Ringkasan Bersih Zona Terpilih */}
      <div className="mt-3 flex flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/90 px-4 py-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <strong className="text-sm font-extrabold text-slate-900">
              {selected.zone.code} — {selected.zone.name}
            </strong>
            <span
              className={`text-xs font-extrabold ${
                selected.result.blockedByDanger ? "text-danger-500" : "text-safe-700"
              }`}
            >
              {selected.result.blockedByDanger
                ? "· Diblokir AI"
                : `· ${formatRupiah(selected.result.netProfit)} bersih`}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Fish className="size-3.5 text-navy-500" aria-hidden="true" />
              {selected.zone.fish.join(" & ")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Waves className="size-3.5 text-navy-500" aria-hidden="true" />
              {formatWave(selected.result.waveM)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="size-3.5 text-navy-500" aria-hidden="true" />
              {selected.result.windKnot} kt
            </span>
            <span className="inline-flex items-center gap-1">
              <Navigation className="size-3.5 text-navy-500" aria-hidden="true" />
              {selected.zone.distanceKm} km
            </span>
          </div>
        </div>

        {selected.result.blockedByDanger ? (
          <button
            type="button"
            onClick={() => onSelectZone(safeFallback.zone.id)}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-danger-500 px-3.5 py-2 text-xs font-bold text-white transition hover:opacity-95"
          >
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Ke {safeFallback.zone.code} Aman
          </button>
        ) : (
          <Link
            href="/planner"
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 transition hover:bg-slate-100"
          >
            <span>Atur Solar</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
