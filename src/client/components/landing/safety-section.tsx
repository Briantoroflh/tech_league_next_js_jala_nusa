"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, CheckCircle2, Copy, Pause, Play, Send } from "lucide-react";
import { SafetyCard } from "./safety-card";

type MessageTab = "depart" | "return" | "overdue";
const TAB_ORDER: MessageTab[] = ["depart", "overdue", "return"];

const TELEGRAM_SAMPLES: Record<
  MessageTab,
  {
    label: string;
    whenHint: string;
    badge: string;
    badgeClass: string;
    time: string;
    lines: string[];
  }
> = {
  depart: {
    label: "1. Berangkat",
    whenHint: "Dikirim otomatis saat nakhoda menyetujui rencana & berangkat dari dermaga.",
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
    label: "3. Sudah Pulang",
    whenHint: "Dikirim saat nakhoda lapor pulang. Pengingat darurat langsung dimatikan.",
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
    label: "2. Telat > 90 Menit",
    whenHint: "Hanya dikirim jika kapal melewati batas waktu pulang tanpa kabar, lengkap dengan GPS terakhir.",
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
  const [tab, setTab] = useState<MessageTab>("depart");
  const [autoDemo, setAutoDemo] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied">("idle");
  const timerRef = useRef<number | null>(null);
  const active = TELEGRAM_SAMPLES[tab];

  useEffect(() => {
    if (!autoDemo) return;
    const id = window.setInterval(() => {
      setTab((prev) => {
        const nextIdx = (TAB_ORDER.indexOf(prev) + 1) % TAB_ORDER.length;
        return TAB_ORDER[nextIdx];
      });
    }, 4200);
    return () => window.clearInterval(id);
  }, [autoDemo]);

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
    <section
      id="keselamatan"
      aria-labelledby="safety-section-title"
      className="jn-scroll-reveal scroll-mt-24"
    >
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Keselamatan &amp; Kabar Keluarga
          </p>
          <h2
            id="safety-section-title"
            className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Terpantau Grup Telegram Posko &amp; WhatsApp Keluarga
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setAutoDemo((v) => !v)}
          aria-label={autoDemo ? "Jeda simulasi keselamatan otomatis" : "Putar simulasi keselamatan otomatis"}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 sm:self-auto"
        >
          {autoDemo ? (
            <>
              <Pause className="size-3.5" aria-hidden />
              <span>Jeda Simulasi</span>
            </>
          ) : (
            <>
              <Play className="size-3.5" aria-hidden />
              <span>Putar Simulasi</span>
            </>
          )}
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Peta Radar tersinkron otomatis dengan status tab Telegram */}
        <SafetyCard
          forcedOverdue={tab === "overdue"}
          onToggleOverdue={() => {
            setAutoDemo(false);
            setTab((prev) => (prev === "overdue" ? "depart" : "overdue"));
          }}
        />

        {/* Pratinjau Bot Telegram + Tombol Salin WA Keluarga */}
        <article className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 place-items-center rounded-xl bg-sky-50 text-sky-700">
                  <Send className="size-4" aria-hidden />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">1 Grup Telegram Posko</h3>
                  <p className="text-xs text-slate-500">
                    Pesan masuk otomatis sesuai posisi kapal di peta kiri
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${active.badgeClass}`}
              >
                <Send className="size-3" aria-hidden />
                {active.badge}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Pilih contoh pesan Telegram"
              className="mt-4 flex gap-1 rounded-2xl bg-slate-100 p-1"
            >
              {(["depart", "overdue", "return"] as MessageTab[]).map((key) => {
                const selected = tab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => {
                      setAutoDemo(false);
                      setTab(key);
                    }}
                    className={`relative flex-1 overflow-hidden rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                      selected
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {TELEGRAM_SAMPLES[key].label}
                    {selected && (
                      <span
                        className="pointer-events-none absolute inset-x-3 bottom-0 h-[3px] origin-left bg-navy-700"
                        style={{
                          animation: autoDemo ? "jn-progress-fill 4.2s linear both" : "none",
                        }}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Kapan pesan ini dikirim */}
            <p className="mt-3 text-xs leading-relaxed text-slate-600">{active.whenHint}</p>

            {/* Pesan Telegram dengan animasi masuk saat berganti */}
            <div
              key={tab}
              role="tabpanel"
              className={`jn-anim-enter mt-2.5 rounded-2xl border p-4 ${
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
                    <AlertTriangle className="size-3.5 text-danger-500 animate-pulse" aria-hidden />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-safe-700" aria-hidden />
                  )}
                  {tab === "overdue" ? "PERINGATAN BOT POSKO" : "Bot JalaNusa"}
                </span>
                <span className="font-semibold tabular-nums">{active.time}</span>
              </div>
              <div className="space-y-1.5 text-sm leading-relaxed text-slate-700">
                {active.lines.map((line, idx) => (
                  <p key={idx} className={idx === 0 ? "font-extrabold text-slate-900" : ""}>
                    {line}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            <p className="text-xs font-medium text-slate-500">
              Keluarga di rumah juga bisa langsung dikabari lewat WhatsApp tanpa mengetik ulang:
            </p>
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
        </article>
      </div>
    </section>
  );
}
