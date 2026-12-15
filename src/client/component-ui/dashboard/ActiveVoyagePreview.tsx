"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Clock3,
  Copy,
  MapPin,
} from "lucide-react";
import BoatIllustration from "@/client/component-ui/BoatIllustration";
import { useChecklist } from "@/client/component-client/ChecklistProvider";
import { CHECKLIST_GROUPS } from "@/lib/checklist";

interface ActiveVoyagePreviewProps {
  tripCheckedIn: boolean;
}

const PRIORITY_SUPPLY_INDICES = [3, 4, 1, 8];

export default function ActiveVoyagePreview({
  tripCheckedIn,
}: ActiveVoyagePreviewProps) {
  const { checkedItems, toggleItem, markAllReady } = useChecklist();
  const [waCopied, setWaCopied] = useState(false);

  const allItems = CHECKLIST_GROUPS.flatMap((group) => [...group.items]);
  const quickSupplies = PRIORITY_SUPPLY_INDICES.map((idx) =>
    allItems.find((item) => item.index === idx),
  ).filter((item): item is (typeof allItems)[number] => Boolean(item));

  const readyCount = checkedItems.filter(Boolean).length;
  const totalCount = checkedItems.length;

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
      aria-labelledby="vessel-card-title"
      className="flex min-w-0 flex-col justify-between gap-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
              Kapal &amp; Bekal
            </p>
            <h2 id="vessel-card-title" className="mt-0.5 text-lg font-extrabold text-slate-900">
              KM Bahari 02 &amp; Posisi Terakhir
            </h2>
          </div>

          <Link
            href="/pelayaran-aktif"
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-navy-800 transition hover:bg-slate-100"
          >
            Peta GPS <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Kartu Ringkas Kapal */}
        <div className="mt-4 flex flex-col gap-3.5 rounded-2xl border border-slate-100 bg-slate-50/90 p-3.5 sm:flex-row sm:items-center">
          <BoatIllustration
            className="h-24 w-full shrink-0 rounded-xl sm:w-28"
            alt="Ilustrasi KM Bahari 02"
          />

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-extrabold text-slate-900">
                KM Bahari 02
              </strong>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  tripCheckedIn
                    ? "bg-safe-700 text-white"
                    : "bg-safe-50 text-safe-700"
                }`}
              >
                {tripCheckedIn ? "Sudah Bersandar ✓" : "Berlayar (65%)"}
              </span>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5 text-navy-500" aria-hidden="true" />
                Tiba 12:30 WIB
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-safe-700" aria-hidden="true" />
                GPS: -7.0512, 106.4680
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
