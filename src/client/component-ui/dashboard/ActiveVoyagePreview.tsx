"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Copy,
  Fish,
  MapPin,
  RotateCcw,
  Ship,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import BoatIllustration from "@/client/component-ui/BoatIllustration";
import { useChecklist } from "@/client/component-client/ChecklistProvider";
import { CHECKLIST_GROUPS } from "@/lib/checklist";

interface ActiveVoyagePreviewProps {
  tripCheckedIn: boolean;
  onToggleCheckIn: () => void;
}

const PRIORITY_SUPPLY_INDICES = [3, 4, 1, 8];

export default function ActiveVoyagePreview({
  tripCheckedIn,
  onToggleCheckIn,
}: ActiveVoyagePreviewProps) {
  const { checkedItems, toggleItem, markAllReady } = useChecklist();
  const [waCopied, setWaCopied] = useState(false);

  const allItems = CHECKLIST_GROUPS.flatMap((group) => [...group.items]);
  const quickSupplies = PRIORITY_SUPPLY_INDICES.map((idx) =>
    allItems.find((item) => item.index === idx),
  ).filter((item): item is (typeof allItems)[number] => Boolean(item));

  const readyCount = checkedItems.filter(Boolean).length;
  const totalCount = checkedItems.length;

  const progress = tripCheckedIn ? 100 : 65;
  const ringCircumference = 263.9;
  const dashLength = ((progress / 100) * ringCircumference).toFixed(1);

  const copyFamilyWa = async () => {
    const text = tripCheckedIn
      ? "[INFO JALANUSA] KM Bahari 02 (Pak Budi) sudah TIBA & BERSANDAR SELAMAT di Dermaga Pelabuhanratu."
      : "[INFO JALANUSA] KM Bahari 02 (Pak Budi) sedang di Zona B (Teluk Timur, ombak 0,7 m aman). Titik GPS terakhir: -7.0512, 106.4680 (https://maps.google.com/?q=-7.0512,106.4680). Estimasi tiba 12:30 WIB.";

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Tetap beri feedback visual meski browser membatasi clipboard tanpa HTTPS
    }
    setWaCopied(true);
    window.setTimeout(() => setWaCopied(false), 2600);
  };

  return (
    <Card className="flex min-w-0 flex-col justify-between gap-4">
      <div>
        <CardTitle
          icon={<Ship size={20} />}
          aside={
            <Link
              href="/pelayaran-aktif"
              className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-bold text-ocean-dark transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
            >
              Peta GPS Lengkap <ArrowRight size={13} />
            </Link>
          }
        >
          Status Kapal &amp; Lapor Posko 1-Ketuk
        </CardTitle>

        <div className="grid gap-3 sm:grid-cols-[minmax(120px,138px)_minmax(0,1fr)_94px]">
          <BoatIllustration
            className="h-34.5 w-full"
            alt="Ilustrasi KM Bahari 02 sedang berlayar"
          />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-extrabold text-ink">KM Bahari 02</h3>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                  tripCheckedIn
                    ? "bg-emerald-600 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {tripCheckedIn ? "Sudah Tiba Aman ✓" : "Sedang Berlayar"}
              </span>
            </div>

            <ul className="mt-2 space-y-1.5 text-xs font-medium text-ink">
              <li className="flex items-center gap-2">
                <MapPin className="size-4 shrink-0 text-ocean" aria-hidden="true" />
                <span>Zona B – Teluk Timur Pelabuhanratu</span>
              </li>
              <li className="flex items-center gap-2">
                <Fish className="size-4 shrink-0 text-ocean" aria-hidden="true" />
                <span>Tongkol &amp; Cakalang</span>
              </li>
              <li className="flex items-center gap-2">
                <Clock3 className="size-4 shrink-0 text-ocean" aria-hidden="true" />
                <span>
                  Berangkat 04:30 · Estimasi tiba <strong>12:30 WIB</strong>
                </span>
              </li>
              <li className="flex items-center gap-2 text-[11px] text-slate-600">
                <MapPin className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>
                  GPS Terakhir: <strong className="text-ink">-7.0512, 106.4680</strong> (ada sinyal)
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="relative grid size-22 place-items-center">
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 size-full -rotate-90"
                aria-hidden="true"
              >
                <circle cx="50" cy="50" r="42" fill="none" stroke="#dce6f5" strokeWidth="9" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={tripCheckedIn ? "#059669" : "#10b981"}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={`${dashLength} ${ringCircumference}`}
                />
              </svg>
              <span className="text-base font-extrabold text-ink">{progress}%</span>
            </div>
            <span className="mt-1 text-[10px] font-bold text-slate-500">
              {tripCheckedIn ? "Trip Selesai" : "Perjalanan"}
            </span>
          </div>
        </div>

        {/* Tombol 1-Ketuk Lapor Posko & Salin WA Keluarga */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleCheckIn}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              tripCheckedIn
                ? "border border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {tripCheckedIn ? (
              <>
                <RotateCcw className="size-4" aria-hidden="true" />
                <span>Ulangi Simulasi Berlayar</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" aria-hidden="true" />
                <span>Sudah Tiba di Dermaga (Lapor Posko)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={copyFamilyWa}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
              waCopied
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-navy-200 bg-navy-50 text-navy-800 hover:bg-navy-100"
            }`}
          >
            {waCopied ? (
              <Check className="size-4" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            <span>{waCopied ? "Tersalin ke HP! ✓" : "Salin Info ke WA Keluarga"}</span>
          </button>
        </div>

        {tripCheckedIn && (
          <p
            role="status"
            className="mt-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
          >
            ✓ Laporan tiba selamat sudah dikirim ke Telegram Posko Dermaga Pelabuhanratu. Alarm
            keterlambatan dimatikan otomatis.
          </p>
        )}
      </div>

      {/* Centang Bekal Penting Langsung di Dashboard (Sinkron dengan Halaman Checklist) */}
      <div className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ClipboardCheck className="size-4 text-navy-700" aria-hidden="true" />
            <h3 className="text-xs font-extrabold text-ink">
              Centang Cepat Bekal Kapal ({readyCount}/{totalCount} Siap)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {readyCount < totalCount && (
              <button
                type="button"
                onClick={markAllReady}
                className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10.5px] font-extrabold text-white transition hover:bg-emerald-700"
              >
                Centang Semua Siap
              </button>
            )}
            <Link
              href="/supplies-checklist"
              className="text-[11px] font-bold text-navy-700 hover:underline"
            >
              Semua (10) →
            </Link>
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {quickSupplies.map((item) => {
            const checked = Boolean(checkedItems[item.index]);
            return (
              <button
                key={item.index}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggleItem(item.index)}
                className={`flex min-h-10.5 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-700 ${
                  checked
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 bg-white text-slate-700 hover:border-navy-200 hover:bg-navy-50/40"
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
