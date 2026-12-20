"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Fish,
  MessageSquare,
  ShieldCheck,
  Volume2,
  Waves,
} from "lucide-react";
import type { ZoneSummaryItem } from "@/client/components/dashboard/dashboard-stats";
import { formatRupiah, formatWave, type DemoZone } from "@/client/lib/demo-data";
import { formatMeter } from "@/lib/tide-data";

interface FishermanQuickPanelProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  stormMode: boolean;
  tripCheckedIn: boolean;
  tideTimeLabel: string;
  tideDepthM: number;
  tideTrend: string;
  tideMessage: string;
  onOpenTide: () => void;
  onSpeakText: (text: string) => void;
}

type QuickTopic = "aman" | "cuan" | "muara";

export default function FishermanQuickPanel({
  evaluations,
  activeZoneId,
  stormMode,
  tripCheckedIn,
  tideTimeLabel,
  tideDepthM,
  tideTrend,
  tideMessage,
  onOpenTide,
  onSpeakText,
}: FishermanQuickPanelProps) {
  const [topic, setTopic] = useState<QuickTopic>("aman");
  const [waCopied, setWaCopied] = useState(false);

  const safeZones = evaluations
    .filter((item) => item.result.waveStatus === "aman")
    .sort((a, b) => b.result.netProfit - a.result.netProfit);
  const best = safeZones[0] ?? evaluations[0];
  const selected =
    evaluations.find((item) => item.zone.id === activeZoneId) ?? best;

  const quickReply =
    topic === "muara"
      ? `Air muara pukul ${tideTimeLabel} WIB setinggi ${formatMeter(tideDepthM)} (${tideTrend}). ${tideMessage}.`
      : topic === "cuan"
        ? `Ikan paling menguntungkan hari ini di ${best.zone.code}: ${best.zone.fish.join(" & ")} (perkiraan untung ${formatRupiah(best.result.netProfit)}).`
        : stormMode
          ? `Cuaca buruk aktif: hindari Zona C. Pilih ${best.zone.code} (${best.zone.name}) dengan ombak ${formatWave(best.result.waveM)}.`
          : `Aman berangkat ke ${selected.zone.code} (${selected.zone.name}), ombak ${formatWave(selected.result.waveM)} dan angin ${selected.result.windKnot} knot.`;

  const copyFamilyWa = async () => {
    const text = tripCheckedIn
      ? "[INFO JALANUSA] KM Bahari 02 (Pak Budi) sudah TIBA SELAMAT di Dermaga Pelabuhanratu."
      : `[INFO JALANUSA] KM Bahari 02 (Pak Budi) menuju ${best.zone.code} (${best.zone.name}), ombak ${formatWave(best.result.waveM)} aman. Perkiraan pulang 12:30 WIB.`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback aman
    }
    setWaCopied(true);
    window.setTimeout(() => setWaCopied(false), 2400);
  };

  return (
    <section
      aria-label="Pendamping cepat nelayan"
      className="flex min-w-0 flex-col justify-between divide-y divide-slate-100 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      {/* 1. TANYA CEPAT + DENGAR SUARA */}
      <div className="pb-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <MessageSquare className="size-4.5 text-navy-700" aria-hidden="true" />
            Tanya Cepat
          </h2>

          <button
            type="button"
            onClick={() => onSpeakText(quickReply)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
          >
            <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
            <span>Dengar</span>
          </button>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Ketuk pertanyaan di bawah untuk jawaban singkat
        </p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {(
            [
              { id: "aman", label: "Aman jalan?", Icon: ShieldCheck },
              { id: "cuan", label: "Ikan cuan?", Icon: Fish },
              { id: "muara", label: "Air muara?", Icon: Waves },
            ] as const
          ).map((btn) => {
            const active = topic === btn.id;
            const BtnIcon = btn.Icon;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(btn.id)}
                className={`inline-flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border px-1.5 py-2 text-[11.5px] font-bold transition sm:flex-row sm:gap-1.5 sm:text-xs ${
                  active
                    ? "border-navy-800 bg-navy-800 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <BtnIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>

        <p
          key={topic}
          role="status"
          className="jn-anim-enter mt-3.5 rounded-2xl border border-sky-100 bg-sky-50/75 px-4 py-3 text-sm font-semibold leading-relaxed text-slate-800"
        >
          {quickReply}
        </p>
      </div>

      {/* 2. KABAR TPI & GRAFIK MUARA */}
      <div className="space-y-3 py-4">
        <div className="flex items-start gap-3">
          <Fish className="mt-0.5 size-4 shrink-0 text-amber-600" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Kabar TPI Hari Ini</p>
            <p className="text-sm font-bold text-slate-900">
              {stormMode
                ? "Ombak Zona C 2,3 m — tetap di Zona A atau B."
                : "Harga Tongkol naik 8% (Rp 28.750/kg)."}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Waves className="size-4 shrink-0 text-sky-600" aria-hidden="true" />
            <div>
              <p className="text-xs font-medium text-slate-500">
                Muara {tideTimeLabel} WIB
              </p>
              <p className="text-sm font-bold text-slate-900">
                {formatMeter(tideDepthM)} · {tideTrend}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenTide}
            className="text-xs font-bold text-navy-700 underline-offset-2 hover:underline"
          >
            Lihat Grafik 24j →
          </button>
        </div>
      </div>

      {/* 3. KABARI KELUARGA 1 TEKAN */}
      <div className="space-y-2 pt-4">
        <p className="text-xs font-medium text-slate-500">
          Sudah siap melaut? Kabari keluarga tanpa mengetik ulang:
        </p>
        <button
          type="button"
          onClick={copyFamilyWa}
          className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-extrabold transition active:scale-[0.99] ${
            waCopied
              ? "border-safe-700 bg-safe-700 text-white"
              : "border-emerald-300 bg-safe-50 text-safe-700 hover:bg-emerald-100"
          }`}
        >
          {waCopied ? (
            <>
              <Check className="size-4" aria-hidden="true" />
              <span>Pesan WA Tersalin — Tinggal Kirim ✓</span>
            </>
          ) : (
            <>
              <Copy className="size-4" aria-hidden="true" />
              <span>Salin Kabar ke WA Keluarga</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
