"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowRight,
  Check,
  Clock3,
  Compass,
  Copy,
  MapPin,
  Sailboat,
} from "lucide-react";
import BoatIllustration from "@/client/components/boat-illustration";
import { useChecklist } from "@/client/checklist-provider";
import { CHECKLIST_GROUPS } from "@/client/lib/checklist";

interface ActiveVoyagePreviewProps {
  tripCheckedIn?: boolean;
  embedded?: boolean;
}

const PRIORITY_SUPPLY_INDICES = [3, 4, 1, 8];

export default function ActiveVoyagePreview({
  tripCheckedIn = false,
  embedded = false,
}: ActiveVoyagePreviewProps) {
  const { checkedItems, toggleItem, markAllReady, activeTrip, isSyncedWithServer } =
    useChecklist();
  const [waCopied, setWaCopied] = useState(false);

  const allItems = CHECKLIST_GROUPS.flatMap((group) => [...group.items]);
  const quickSupplies = isSyncedWithServer && activeTrip
    ? activeTrip.checklist.slice(0, 4).map((item, idx) => ({
        index: idx,
        label: item.itemName,
      }))
    : PRIORITY_SUPPLY_INDICES.map((idx) =>
        allItems.find((item) => item.index === idx),
      ).filter((item): item is (typeof allItems)[number] => Boolean(item));

  const readyCount = checkedItems.filter(Boolean).length;
  const totalCount = checkedItems.length;
  const tripPct = tripCheckedIn
    ? 100
    : activeTrip
      ? activeTrip.progressPct
      : 65;
  const displayVesselName = activeTrip?.vesselName ?? "KM Bahari 02";
  const displayZoneCode = activeTrip?.targetZoneCode ?? "Zona B";
  const displayGpsText = activeTrip?.lastKnownGps
    ? `${activeTrip.lastKnownGps.latitude.toFixed(4)}, ${activeTrip.lastKnownGps.longitude.toFixed(4)}`
    : "-7.0512, 106.4680";
  const displayEtaText = activeTrip
    ? `${new Intl.DateTimeFormat("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(activeTrip.estimatedReturnAt))} WIB`
    : "12:30 WIB";

  const copyFamilyWa = async () => {
    const text = tripCheckedIn
      ? "[INFO JALANUSA] KM Bahari 02 (Pak Budi) sudah TIBA & BERSANDAR SELAMAT di Dermaga Pelabuhanratu."
      : "[INFO JALANUSA] KM Bahari 02 (Pak Budi) di Zona B (Teluk Timur, ombak 0,7 m aman). GPS terakhir: -7.0512, 106.4680 (https://maps.google.com/?q=-7.0512,106.4680). Estimasi tiba 12:30 WIB.";

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Tetap tampilkan tanda tersalin untuk demo lokal
    }
    setWaCopied(true);
    setTimeout(() => setWaCopied(false), 2600);
  };

  return (
    <section
      aria-labelledby={embedded ? undefined : "vessel-card-title"}
      className={
        embedded
          ? "grid min-w-0 gap-5 lg:grid-cols-[1.1fr_0.9fr] lg:items-start"
          : "flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
      }
    >
      <div>
        {!embedded && (
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
                Kapal &amp; Bekal
              </p>
              <h2 id="vessel-card-title" className="mt-0.5 text-lg font-extrabold text-slate-900">
                KM Bahari 02 &amp; Posisi Terakhir
              </h2>
            </div>

            <Link
              href="/pelayaran"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-navy-800 transition hover:bg-slate-100"
            >
              Peta GPS <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Kartu Ringkas Kapal + Progress Ring Pelayaran */}
        <div className="flex flex-col gap-3.5 rounded-2xl bg-slate-50/90 p-3.5 sm:flex-row sm:items-center">
          <BoatIllustration
            className="h-24 w-full shrink-0 rounded-xl sm:w-28"
            alt="Ilustrasi KM Bahari 02"
          />

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="text-sm font-extrabold text-slate-900">
                  {displayVesselName}
                </strong>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    tripCheckedIn
                      ? "bg-safe-700 text-white"
                      : "bg-safe-50 text-safe-700"
                  }`}
                >
                  {tripCheckedIn ? "Sudah Bersandar ✓" : "Sedang Berlayar"}
                </span>
              </div>

              <div className="jn-progress-ring-wrap shrink-0">
                <progress
                  value={tripPct}
                  max={100}
                  aria-label="Progres pelayaran KM Bahari 02"
                  aria-valuetext={tripCheckedIn ? "100%, sudah bersandar" : "65%, sedang berlayar"}
                  className="jn-progress-ring"
                  style={
                    {
                      "--size": "44px",
                      "--thickness": "5px",
                      "--jn-ring-val": tripPct,
                    } as CSSProperties
                  }
                />
                <span
                  aria-hidden="true"
                  className="absolute text-[10px] font-extrabold text-navy-900"
                >
                  {tripPct}%
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-navy-500" aria-hidden="true" />
                Tiba {displayEtaText}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-safe-700" aria-hidden="true" />
                GPS: {displayGpsText}
              </span>
            </div>

            <div className="pt-0.5">
              <button
                type="button"
                onClick={copyFamilyWa}
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition ${
                  waCopied
                    ? "border-safe-500 bg-safe-50 text-safe-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                {waCopied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5 text-navy-500" aria-hidden="true" />
                )}
                <span>{waCopied ? "Tersalin ke HP ✓" : "Salin Info WA Keluarga"}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Jalur Pelayaran Mini (Posisi Perahu Aman Tanpa Bertabrakan) */}
        <div className="mt-3 rounded-2xl border border-sky-100 bg-linear-to-r from-sky-50/70 via-navy-50/45 to-safe-50/55 px-5 py-3">
          <div className="relative flex items-center justify-between">
            <div
              aria-hidden="true"
              className="absolute inset-x-8 top-3.5 border-t-2 border-dashed border-navy-200"
            />
            {!tripCheckedIn && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 z-20 -translate-x-1/2 transition-all duration-500"
                style={{ left: "72%" }}
              >
                <span className="jn-anim-bob grid size-6 place-items-center rounded-full bg-[#ff6d00] text-[#0e1636] shadow-sm ring-2 ring-white">
                  <Sailboat className="size-3.5" />
                </span>
              </div>
            )}

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="grid size-7 place-items-center rounded-full bg-navy-800 text-white">
                <Anchor className="size-3" aria-hidden="true" />
              </span>
              <span className="mt-1 text-[11px] font-bold text-slate-700">Dermaga</span>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span className="grid size-7 place-items-center rounded-full bg-safe-700 text-white">
                <Compass className="size-3" aria-hidden="true" />
              </span>
              <span className="mt-1 text-[11px] font-bold text-safe-700">
                {displayZoneCode}
              </span>
            </div>

            <div className="relative z-10 flex flex-col items-center text-center">
              <span
                className={`grid size-7 place-items-center rounded-full text-white ${
                  tripCheckedIn ? "bg-safe-700" : "bg-sky-600"
                }`}
              >
                <MapPin className="size-3" aria-hidden="true" />
              </span>
              <span className="mt-1 text-[11px] font-bold text-slate-700">
                {tripCheckedIn ? "Sandar ✓" : "Sandar 12:30"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Centang Bekal Penting */}
      <div>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-700">
            Bekal Penting ({readyCount}/{totalCount} siap)
          </span>
          <div className="flex items-center gap-3 text-xs font-bold">
            {readyCount < totalCount && (
              <button
                type="button"
                onClick={markAllReady}
                className="text-safe-700 hover:underline"
              >
                Siapkan Semua
              </button>
            )}
            <Link
              href="/supplies-checklist"
              className="text-navy-700 hover:underline"
            >
              Semua ({totalCount}) →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {quickSupplies.map((item) => {
            const checked = Boolean(checkedItems[item.index]);
            return (
              <button
                key={item.index}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleItem(item.index)}
                className={`flex min-h-10.5 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  checked
                    ? "border-emerald-200 bg-safe-50/70 text-safe-700"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`grid size-4.5 shrink-0 place-items-center rounded-md border ${
                    checked
                      ? "border-safe-700 bg-safe-700 text-white"
                      : "border-slate-300 bg-white text-transparent"
                  }`}
                >
                  <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
