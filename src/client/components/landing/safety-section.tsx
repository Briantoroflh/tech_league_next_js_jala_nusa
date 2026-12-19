"use client";

import { useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Copy, Send } from "lucide-react";
import { SafetyCard } from "./safety-card";

type MessageTab = "depart" | "return" | "overdue";

const TELEGRAM_SAMPLES: Record<
  MessageTab,
  {
    label: string;
    badge: string;
    badgeClass: string;
    time: string;
    lines: string[];
  }
> = {
  depart: {
    label: "Berangkat",
    badge: "Izin Nakhoda (HITL)",
    badgeClass: "bg-safe-50 text-safe-700",
    time: "04:30 WIB",
    lines: [
      "[LAPORAN KEBERANGKATAN - JALANUSA]",
      "KM Bahari 02 (Pak Budi) menuju Zona B (Teluk Timur) — Target: Tongkol & Cakalang.",
      "Cuaca: Cerah, Ombak 0,7 m (AMAN). Berangkat 04:30 WIB | Pulang 12:30 WIB.",
    ],
  },
  return: {
    label: "Check-In Pulang",
    badge: "Self-Updating Profit",
    badgeClass: "bg-navy-50 text-navy-700",
    time: "12:15 WIB",
    lines: [
      "[KAPAL KEMBALI SELAMAT - JALANUSA]",
      "KM Bahari 02 telah bersandar dan Check-In 12:15 WIB di Dermaga Pelabuhanratu.",
      "Watchdog ditutup. Profit aktual memperbarui kalibrasi harga zona.",
    ],
  },
  overdue: {
    label: "Telat Pulang",
    badge: "Alarm Watchdog",
    badgeClass: "bg-danger-50 text-danger-500",
    time: "14:00 WIB",
    lines: [
      "[PERINGATAN TERLAMBAT PULANG — JALANUSA]",
      "KM Bahari 02 (Pak Budi) — Belum Check-In (Lewat 90 menit dari 12:30 WIB).",
      "GPS Terakhir: -7.0512, 106.4680 → maps.google.com/?q=-7.0512,106.4680",
      "Cuaca Terbaru (AI): WASPADA — Ombak Zona B 1,9 m (18 knot). Petugas mohon verifikasi.",
    ],
  },
};

const WA_FAMILY_TEXT =
  "Assalamualaikum, KM Bahari 02 (Pak Budi) berangkat melaut pukul 04:30 WIB ke Zona B (Teluk Timur), target Tongkol & Cakalang. Cuaca aman (ombak 0,7 m). InsyaAllah bersandar sekitar 12:30 WIB. Info sudah tercatat di Posko Dermaga JalaNusa.";

export function SafetySection() {
  const [tab, setTab] = useState<MessageTab>("overdue");
  const [copied, setCopied] = useState(false);
  const active = TELEGRAM_SAMPLES[tab];

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(WA_FAMILY_TEXT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <section id="keselamatan" aria-labelledby="safety-section-title" className="scroll-mt-24">
      <div className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
          Keselamatan &amp; Komunikasi
        </p>
        <h2
          id="safety-section-title"
          className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
        >
          Terpantau Posko Telegram, Gratis Salin Info ke WA Keluarga
        </h2>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <SafetyCard />

        {/* Pratinjau Bot Telegram + Tombol Salin WA Keluarga */}
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-sky-50 text-sky-600">
                  <Send className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">1 Grup Posko Telegram</p>
                  <p className="text-xs text-slate-500">Klik tab untuk melihat template pesan</p>
                </div>
              </div>

              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${active.badgeClass}`}>
                {active.badge}
              </span>
            </div>

            <div className="mt-4 flex gap-1.5 rounded-2xl bg-slate-100 p-1">
              {(["depart", "return", "overdue"] as MessageTab[]).map((key) => {
                const selected = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    className={`flex-1 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      selected
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {TELEGRAM_SAMPLES[key].label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#f6f9fe] p-4">
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-bold text-navy-700">
                  {tab === "overdue" ? (
                    <AlertTriangle className="size-3.5 text-danger-500" aria-hidden />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-safe-700" aria-hidden />
                  )}
                  JalaNusa Bot
                </span>
                <span className="tabular-nums">{active.time}</span>
              </div>
              <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-700">
                {active.lines.map((line, idx) => (
                  <p key={idx} className={idx === 0 ? "font-extrabold text-slate-900" : ""}>
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopyWa}
            className={`mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
              copied
                ? "border-safe-500 bg-safe-50 text-safe-700"
                : "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {copied ? (
              <>
                <Check className="size-4" aria-hidden />
                <span>Tersalin! Tinggal tempel ke WhatsApp Keluarga</span>
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden />
                <span>Uji Salin Info untuk WhatsApp Keluarga (Gratis)</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
