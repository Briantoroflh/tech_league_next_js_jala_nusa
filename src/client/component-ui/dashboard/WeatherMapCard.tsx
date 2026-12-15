"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CloudSun,
  Fish,
  Navigation,
  Waves,
  Wind,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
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
  aman: "bg-emerald-500",
  waspada: "bg-amber-500",
  bahaya: "bg-red-500",
};

const SUMMARY_TONE: Record<WaveStatus, string> = {
  aman: "border-emerald-200 bg-emerald-50/60",
  waspada: "border-amber-200 bg-amber-50/65",
  bahaya: "border-red-200 bg-red-50/70",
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
    <Card className="flex min-w-0 flex-col">
      <div id="peta-zona" className="scroll-mt-4">
        <CardTitle
          icon={<CloudSun size={20} />}
          aside={
            <button
              type="button"
              role="switch"
              aria-checked={stormMode}
              onClick={onToggleStorm}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
                stormMode
                  ? "border-amber-400 bg-amber-100 text-amber-900"
                  : "border-emerald-200 bg-safe-50 text-safe-700 hover:bg-emerald-100"
              }`}
            >
              <span
                className={`size-1.5 rounded-full ${
                  stormMode ? "bg-amber-600" : "bg-safe-500"
                }`}
              />
              {stormMode ? "Ombak Besar: Aktif" : "Cuaca Normal"}
            </button>
          }
        >
          Peta Ombak &amp; Zona Ikan
        </CardTitle>
      </div>

      {/* 3 Tombol Pilih Zona Sejajar 1 Baris (Tidak Menumpuk di HP) */}
      <div className="mb-2.5 grid grid-cols-3 gap-1.5" role="group" aria-label="Pilih zona melaut">
        {orderedZones.map(({ zone, result }) => {
          const active = zone.id === activeZoneId;
          const blocked = result.blockedByDanger;
          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectZone(zone.id)}
              className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-700 ${
                active
                  ? "border-navy-700 bg-navy-50/80 ring-2 ring-navy-700/20"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <span className="flex w-full items-center justify-between gap-1 text-xs font-extrabold text-ink">
                <span>{zone.code}</span>
                <span
                  className={`size-2 rounded-full ${DOT_TONE[result.waveStatus]}`}
                  aria-hidden="true"
                />
              </span>
              <span className="mt-0.5 text-[10.5px] font-semibold text-slate-600">
                {blocked ? `Bahaya · ${formatWave(result.waveM)}` : formatWave(result.waveM)}
              </span>
            </button>
          );
        })}
      </div>

      <CartoonZoneMap
        evaluations={mapItems}
        activeZoneId={activeZoneId}
        maxRadiusKm={64}
        stormMode={stormMode}
        onSelectZone={onSelectZone}
        compact
        titleBadge="Teluk Pelabuhanratu"
        className="min-h-56 flex-1 rounded-xl sm:min-h-64"
      />

      {/* Ringkasan Singkat Zona Terpilih */}
      <div
        className={`mt-2.5 flex flex-col justify-between gap-2.5 rounded-2xl border p-3 sm:flex-row sm:items-center ${
          SUMMARY_TONE[selected.result.waveStatus]
        }`}
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <strong className="text-xs font-extrabold text-ink sm:text-sm">
              {selected.zone.code} — {selected.zone.name}
            </strong>
            <span
              className={`text-xs font-extrabold ${
                selected.result.blockedByDanger ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {selected.result.blockedByDanger
                ? "· Diblokir AI"
                : `· Bersih ${formatRupiah(selected.result.netProfit)}`}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Fish className="size-3 text-navy-700" aria-hidden="true" />
              {selected.zone.fish.join(" & ")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Waves className="size-3 text-navy-700" aria-hidden="true" />
              {formatWave(selected.result.waveM)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="size-3 text-navy-700" aria-hidden="true" />
              {selected.result.windKnot} kt
            </span>
            <span className="inline-flex items-center gap-1">
              <Navigation className="size-3 text-navy-700" aria-hidden="true" />
              {selected.zone.distanceKm} km
            </span>
          </div>
        </div>

        {selected.result.blockedByDanger ? (
          <button
            type="button"
            onClick={() => onSelectZone(safeFallback.zone.id)}
            className="inline-flex min-h-9.5 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-red-700"
          >
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Ke {safeFallback.zone.code} Aman
          </button>
        ) : (
          <Link
            href="/planner"
            className="inline-flex min-h-9.5 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#ff6d00] px-3.5 py-1.5 text-xs font-extrabold text-[#0e1636] transition hover:brightness-105"
          >
            <span>Atur Solar</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </Card>
  );
}
