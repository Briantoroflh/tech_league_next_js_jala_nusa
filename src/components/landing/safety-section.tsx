"use client";

import { useRef, useState } from "react";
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
    label: "Saat Berangkat",
    badge: "Jadwal Berangkat",
    badgeClass: "bg-safe-50 text-safe-700",
    time: "04:30 WIB",
    lines: [
      "[LAPORAN BERANGKAT - JALANUSA]",
      "KM Bahari 02 (Pak Budi) menuju Zona B (Teluk Timur) — Target: Tongkol & Cakalang.",
      "Cuaca: Cerah, Ombak 0,7 m (Aman). Berangkat 04:30 WIB | Perkiraan pulang 12:30 WIB.",
    ],
  },
  return: {
    label: "Sudah Pulang",
    badge: "Pulang Selamat",
    badgeClass: "bg-navy-50 text-navy-700",
    time: "12:15 WIB",
    lines: [
      "[KAPAL SUDAH BERSANDAR - JALANUSA]",
      "KM Bahari 02 sudah lapor pulang pukul 12:15 WIB di Dermaga Pelabuhanratu.",
      "Pengingat keterlambatan dimatikan. Catatan hasil tangkapan tersimpan.",
    ],
  },
  overdue: {
    label: "Telat > 90 Menit",
    badge: "Peringatan Darurat",
    badgeClass: "bg-danger-50 text-danger-500",
    time: "14:00 WIB",
    lines: [
      "[PERINGATAN TELAT PULANG — JALANUSA]",
      "KM Bahari 02 (Pak Budi) belum lapor pulang (lewat 90 menit dari 12:30 WIB).",
      "Lokasi Terakhir: -7.0512, 106.4680 → maps.google.com/?q=-7.0512,106.4680",
      "Cuaca Zona B: Hati-hati — Ombak 1,9 m (18 knot). Petugas dermaga mohon cek kapal.",
    ],
  },
};

const WA_FAMILY_TEXT =
  "Assalamualaikum, KM Bahari 02 (Pak Budi) berangkat melaut pukul 04:30 WIB ke Zona B (Teluk Timur), target Tongkol & Cakalang. Cuaca aman (ombak 0,7 m). InsyaAllah bersandar sekitar 12:30 WIB. Info sudah tercatat di Posko Dermaga JalaNusa.";

export function SafetySection() {
  const [tab, setTab] = useState<MessageTab>("overdue");
  const [copyState, setCopyState] = useState<"idle" | "copied">("idle");
  const timerRef = useRef<number | null>(null);
  const active = TELEGRAM_SAMPLES[tab];

  const handleCopyWa = async () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    try {
      await navigator.clipboard.writeText(WA_FAMILY_TEXT);
    } catch {
      // Fallback aman bila clipboard dibatasi
    }
    setCopyState("copied");
    timerRef.current = window.setTimeout(() => setCopyState("idle"), 2400);
  };

  return (
    <section id="keselamatan" aria-labelledby="safety-section-title" className="scroll-mt-24">
      <div className="mb-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
          Keselamatan &amp; Kabar Keluarga
        </p>
        <h2
          id="safety-section-title"
          className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
        >
          Terpantau Grup Telegram Posko, Gratis Salin Info ke WhatsApp Keluarga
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
                  <p className="text-sm font-extrabold text-slate-900">1 Grup Telegram Posko</p>
                  <p className="text-xs text-slate-500">
                    Contoh laporan otomatis yang diterima petugas dermaga:
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${active.badgeClass}`}
              >
                <Send className="size-3" aria-hidden />
                {active.badge}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Pilih contoh pesan Telegram"
              className="mt-4 flex gap-1.5 rounded-2xl bg-slate-100 p-1"
            >
              {(["depart", "return", "overdue"] as MessageTab[]).map((key) => {
                const selected = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTab(key)}
                    className={`relative flex-1 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      selected
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {TELEGRAM_SAMPLES[key].label}
                    {selected && (
                      <span
                        className="pointer-events-none absolute inset-x-4 bottom-0 border-b-2 border-navy-700"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              className={`mt-4 rounded-2xl border p-4 ${
                tab === "overdue"
                  ? "border-rose-200/80 bg-rose-50/45"
                  : "border-slate-200/80 bg-[#f6f9fe]"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                <span
                  className={`inline-flex items-center gap-1.5 font-extrabold ${
                    tab === "overdue" ? "text-danger-500" : "text-navy-700"
                  }`}
                >
                  {tab === "overdue" ? (
                    <AlertTriangle className="size-3.5 text-danger-500" aria-hidden />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-safe-700" aria-hidden />
                  )}
                  {tab === "overdue" ? "PERINGATAN BOT POSKO" : "Bot JalaNusa"}
                </span>
                <span className="font-semibold tabular-nums">{active.time}</span>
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

          <div className="mt-4">
            <button
              type="button"
              onClick={handleCopyWa}
              className={`inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                copyState === "copied"
                  ? "border-safe-500 bg-safe-50 text-safe-700"
                  : "border-slate-200 bg-slate-50 text-slate-800 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
              }`}
            >
              {copyState === "copied" ? (
                <>
                  <Check className="size-4 text-safe-700" aria-hidden />
                  <span>Tersalin — tinggal tempel ke WhatsApp keluarga</span>
                </>
              ) : (
                <>
                  <Copy className="size-4 text-navy-700" aria-hidden />
                  <span>Salin Pesan Keberangkatan untuk WhatsApp Keluarga</span>
                </>
              )}
            </button>
            <p className="sr-only" role="status">
              {copyState === "copied" ? "Teks pesan keberangkatan berhasil disalin." : ""}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
