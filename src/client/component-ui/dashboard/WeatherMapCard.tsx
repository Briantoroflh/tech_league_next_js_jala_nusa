"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CloudSun,
  Fish,
  Navigation,
  ShieldCheck,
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

const STATUS_STYLE: Record<
  WaveStatus,
  { badge: string; label: string; border: string; bg: string }
> = {
  aman: {
    badge: "bg-emerald-600 text-white",
    label: "Aman Melaut",
    border: "border-emerald-300 bg-emerald-50/75",
    bg: "border-emerald-200 bg-emerald-50/60",
  },
  waspada: {
    badge: "bg-amber-500 text-[#0e1636]",
    label: "Hati-hati Ombak",
    border: "border-amber-300 bg-amber-50/80",
    bg: "border-amber-200 bg-amber-50/60",
  },
  bahaya: {
    badge: "bg-red-600 text-white",
    label: "Bahaya · Dilarang",
    border: "border-red-300 bg-red-50/80",
    bg: "border-red-200 bg-red-50/70",
  },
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

  // Urutan paling mudah dipahami nelayan: Zona B (unggulan), Zona A (dekat), Zona C (jauh)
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

  const selStyle = STATUS_STYLE[selected.result.waveStatus];

  return (
    <Card className="flex min-w-0 flex-col">
      <div id="peta-zona" className="scroll-mt-4">
        <CardTitle
          icon={<CloudSun size={21} />}
          aside={
            <button
              type="button"
              role="switch"
              aria-checked={stormMode}
              onClick={onToggleStorm}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                stormMode
                  ? "border-amber-400 bg-amber-100 text-amber-900"
                  : "border-emerald-200 bg-safe-50 text-safe-700 hover:bg-emerald-100"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  stormMode ? "bg-amber-600" : "bg-safe-500"
                }`}
              />
              {stormMode ? "Simulasi Ombak Besar: Aktif" : "Cuaca Normal · Data Live"}
            </button>
          }
        >
          Pilih Zona &amp; Cek Peta Ombak
        </CardTitle>
      </div>

      <p className="mb-2.5 text-xs text-slate-600">
        Ketuk <strong>Zona A, B, atau C</strong> di tombol sebelah kanan atau langsung di peta
        untuk melihat tinggi ombak dan perkiraan hasilnya.
      </p>

      {/* Peta di Kiri + 3 Tombol Zona Besar Mudah Diketuk di Kanan */}
      <div className="flex flex-col gap-3 lg:flex-row">
        <CartoonZoneMap
          evaluations={mapItems}
          activeZoneId={activeZoneId}
          maxRadiusKm={64}
          stormMode={stormMode}
          onSelectZone={onSelectZone}
          compact
          titleBadge="Teluk Pelabuhanratu"
          className="min-h-60 flex-1 rounded-xl"
        />

        <div className="flex flex-col gap-2 lg:w-60">
          {orderedZones.map(({ zone, result }) => {
            const active = zone.id === activeZoneId;
            const st = STATUS_STYLE[result.waveStatus];
            const blocked = result.blockedByDanger;

            return (
              <button
                key={zone.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectZone(zone.id)}
                className={`flex w-full flex-col rounded-xl border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                  active
                    ? "border-navy-700 bg-navy-50/75 ring-2 ring-navy-700/20"
                    : "border-slate-200 bg-white hover:border-navy-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-ink">
                    {zone.code} · {zone.name.split(" ")[0]}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${st.badge}`}
                  >
                    {formatWave(result.waveM)}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] font-medium text-slate-600">
                  Ikan: {zone.fish.join(" & ")}
                </p>
                <p
                  className={`mt-0.5 text-[11px] font-extrabold ${
                    blocked ? "text-red-700" : "text-emerald-700"
                  }`}
                >
                  {blocked
                    ? "Diblokir AI · Ombak Berbahaya"
                    : `Untung ${formatRupiah(result.netProfit)}`}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Ringkasan Penjelasan Zona Terpilih (Bahasa Sederhana & Aksi Jelas) */}
      <div className={`mt-3 rounded-2xl border p-3.5 ${selStyle.bg}`}>
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${selStyle.badge}`}>
                {selStyle.label}
              </span>
              <span className="text-sm font-extrabold text-ink">
                {selected.zone.code} — {selected.zone.name}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-700">
              <span className="inline-flex items-center gap-1">
                <Waves className="size-3.5 text-navy-700" aria-hidden="true" />
                Ombak {formatWave(selected.result.waveM)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Wind className="size-3.5 text-navy-700" aria-hidden="true" />
                Angin {selected.result.windKnot} knot
              </span>
              <span className="inline-flex items-center gap-1">
                <Navigation className="size-3.5 text-navy-700" aria-hidden="true" />
                Jarak {selected.zone.distanceKm} km
              </span>
              <span className="inline-flex items-center gap-1">
                <Fish className="size-3.5 text-navy-700" aria-hidden="true" />
                {selected.zone.fish.join(" & ")}
              </span>
            </div>
          </div>

          {selected.result.blockedByDanger ? (
            <button
              type="button"
              onClick={() => onSelectZone(safeFallback.zone.id)}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-red-700"
            >
              <AlertTriangle className="size-4" aria-hidden="true" />
              <span>Kembali ke {safeFallback.zone.code} Aman</span>
            </button>
          ) : (
            <Link
              href="/planner"
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#ff6d00] px-4 py-2 text-xs font-extrabold text-[#0e1636] shadow-xs transition hover:brightness-105"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              <span>Atur Solar ke {selected.zone.code}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
