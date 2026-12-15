"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Clock3,
  Copy,
  MapPin,
  Ship,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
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
    <Card className="flex min-w-0 flex-col justify-between gap-3.5">
      <div>
        <CardTitle
          icon={<Ship size={20} />}
          aside={
            <Link
              href="/pelayaran-aktif"
              className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-ocean-dark transition hover:bg-blue-100"
            >
              Peta GPS <ArrowRight size={12} />
            </Link>
          }
        >
          Kapal &amp; Bekal Berangkat
        </CardTitle>

        {/* Info Kapal Ringkas Sejajar (Tidak Memanjang ke Bawah) */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-3 sm:flex-row sm:items-center">
          <BoatIllustration
            className="h-24 w-full shrink-0 sm:w-32"
            alt="Ilustrasi KM Bahari 02"
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-sm font-extrabold text-ink">KM Bahari 02</strong>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  tripCheckedIn
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {tripCheckedIn ? "Sudah Bersandar ✓" : "Berlayar (65%)"}
              </span>
            </div>

            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Clock3 className="size-3.5 shrink-0 text-navy-700" aria-hidden="true" />
              <span>
                Estimasi tiba: <strong className="text-ink">12:30 WIB</strong>
              </span>
            </p>
            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <MapPin className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>
                GPS Terakhir: <strong className="text-ink">-7.0512, 106.4680</strong>
              </span>
            </p>

            <div className="pt-1">
              <button
                type="button"
                onClick={copyFamilyWa}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition ${
                  waCopied
                    ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                    : "border-navy-200 bg-white text-navy-800 hover:bg-navy-50"
                }`}
              >
                {waCopied ? (
                  <Check className="size-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                <span>{waCopied ? "Tersalin! ✓" : "Salin Info WA Keluarga"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Centang Cepat 4 Bekal Utama */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-ink">
            <ClipboardCheck className="size-4 text-navy-700" aria-hidden="true" />
            Centang Bekal Penting ({readyCount}/{totalCount})
          </span>
          <div className="flex items-center gap-2">
            {readyCount < totalCount && (
              <button
                type="button"
                onClick={markAllReady}
                className="rounded-lg bg-emerald-600 px-2 py-1 text-[10.5px] font-extrabold text-white transition hover:bg-emerald-700"
              >
                Siapkan Semua
              </button>
            )}
            <Link
              href="/supplies-checklist"
              className="text-[11px] font-bold text-navy-700 hover:underline"
            >
              Semua →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {quickSupplies.map((item) => {
            const checked = Boolean(checkedItems[item.index]);
            return (
              <button
                key={item.index}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleItem(item.index)}
                className={`flex min-h-10 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-bold transition ${
                  checked
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`grid size-4.5 shrink-0 place-items-center rounded-md border ${
                    checked
                      ? "border-emerald-600 bg-emerald-600 text-white"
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
    </Card>
  );
}
