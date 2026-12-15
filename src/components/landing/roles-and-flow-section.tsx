"use client";

import { useState, type CSSProperties } from "react";
import {
  Anchor,
  ArrowRight,
  ArrowUp,
  Bot,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Copy,
  Map,
  Radio,
  ShieldCheck,
  UserCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { formatRupiah } from "@/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

const FLOW_STEPS = [
  {
    step: "01",
    short: "Modal & Kapal",
    icon: Wallet,
    ai: "Memecah input modal menjadi 4 subtugas & menghitung radius jangkauan solar kapal.",
    human: "Nelayan menggeser slider solar & es (atau dibantu Petugas Dermaga).",
  },
  {
    step: "02",
    short: "Ombak & Harga",
    icon: Map,
    ai: "Menarik ombak Open-Meteo & Auto-Sync harga TPI, lalu menyaring zona aman (<1,2 m).",
    human: "Membandingkan 2–3 pilihan zona & melihat rincian untung bersih transparan.",
  },
  {
    step: "03",
    short: "Kerja HITL",
    icon: Zap,
    ai: "AI memprediksi ombak, deteksi zona ikan, dan hitung untung bersih otomatis.",
    human: "Nakhoda mengonfirmasi izin berlayar; Posko Dermaga memantau via Telegram.",
  },
  {
    step: "04",
    short: "GPS & Check-In",
    icon: Anchor,
    ai: "Simpan Last Known GPS saat sinyal masuk; jika telat 90 menit kirim alarm + link Maps.",
    human: "Nakhoda geser slider Check-In pulang & isi profit aktual untuk kalibrasi AI.",
  },
] as const;

export function RolesAndFlowSection() {
  const { role, setRole, fuelLiters, iceKg, active } = useLandingDemo();
  const [stepIdx, setStepIdx] = useState(2); // Default tampilkan gerbang HITL (03)
  const [hitlApproved, setHitlApproved] = useState(false);
  const [waCopied, setWaCopied] = useState(false);
  const [checkInProgress, setCheckInProgress] = useState(15);

  const activeStep = FLOW_STEPS[stepIdx];
  const checkedIn = checkInProgress >= 92;

  const roleCards =
    role === "nakhoda"
      ? [
          {
            num: "01",
            icon: Wallet,
            title: "Atur Modal & Kapal",
            summary: `KM Bahari 02 • ${fuelLiters}L Solar • ${iceKg}kg Es`,
            action: null,
          },
          {
            num: "02",
            icon: ClipboardCheck,
            title: "Setujui & Salin WA",
            summary: `Rencana ${active.zone.code} siap disetujui`,
            action: "copyWa" as const,
          },
          {
            num: "03",
            icon: Anchor,
            title: "Check-In & Profit",
            summary: `Profit • Estimasi Pulang 12:30 • Untung ${formatRupiah(active.result.netProfit)}`,
            action: null,
          },
        ]
      : [
          {
            num: "01",
            icon: UserCheck,
            title: "Dampingi Nakhoda",
            summary: "Bantu input modal atau Check-In pulang jika HP nakhoda mati",
            action: null,
          },
          {
            num: "02",
            icon: Radio,
            title: "Pantau Grup Telegram",
            summary: "Semua laporan berangkat & pulang masuk ke 1 Grup Posko",
            action: null,
          },
          {
            num: "03",
            icon: ShieldCheck,
            title: "Validator Alarm GPS",
            summary: "Verifikasi cepat koordinat & ombak saat kapal telat > 90 menit",
            action: null,
          },
        ];

  const handleQuickCopyWa = async () => {
    const text = `KM Bahari 02 menuju ${active.zone.code} (${active.zone.name}), modal ${fuelLiters}L solar & ${iceKg}kg es, estimasi untung bersih ${formatRupiah(active.result.netProfit)}.`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback handled cleanly by visual confirmation
    }
    setWaCopied(true);
    window.setTimeout(() => setWaCopied(false), 2000);
  };

  return (
    <section id="alur-peran" aria-labelledby="flow-title" className="scroll-mt-24 space-y-6">
      {/* Bagian A: Alur Pipeline 2 Peran Tanpa Admin Manual */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
              2 Peran · Tanpa Admin Manual
            </p>
            <h2
              id="flow-title"
              className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
            >
              Satu layar untuk Nakhoda &amp; Posko Dermaga
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {role === "nakhoda"
                ? "90% penggunaan · Di darat sebelum berangkat & pasca-sandar"
                : "1 layar yang sama · Tanpa login atau dashboard admin terpisah"}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Pilih peran pengguna"
            className="inline-flex w-full rounded-2xl bg-slate-100 p-1 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === "nakhoda"}
              onClick={() => setRole("nakhoda")}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition sm:flex-none sm:text-sm ${
                role === "nakhoda"
                  ? "bg-navy-800 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Compass className="size-4" aria-hidden />
              Nelayan / Nakhoda
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === "petugas"}
              onClick={() => setRole("petugas")}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition sm:flex-none sm:text-sm ${
                role === "petugas"
                  ? "bg-navy-800 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="size-4" aria-hidden />
              Petugas Dermaga
            </button>
          </div>
        </div>

        {/* Kartu Alur 3 Langkah Terhubung */}
        <div className="mt-5 grid gap-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-center">
          {roleCards.map((card, index) => (
            <div key={card.num} className="contents">
              <div className="flex flex-col justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4 transition hover:border-navy-200 hover:bg-white">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-navy-100 text-[11px] font-extrabold text-navy-800">
                      {card.num}
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900">{card.title}</h3>
                  </div>

                  {card.action === "copyWa" ? (
                    <button
                      type="button"
                      onClick={handleQuickCopyWa}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10.5px] font-bold transition ${
                        waCopied
                          ? "border-safe-500 bg-safe-50 text-safe-700"
                          : "border-slate-200 bg-white text-navy-700 hover:bg-navy-50"
                      }`}
                    >
                      {waCopied ? <Check className="size-3" /> : <Copy className="size-3" />}
                      {waCopied ? "Tersalin" : "Salin Rencana WA"}
                    </button>
                  ) : (
                    <card.icon className="size-4 shrink-0 text-slate-400" aria-hidden />
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-600">{card.summary}</p>
              </div>

              {index < roleCards.length - 1 && (
                <div className="hidden justify-center lg:flex" aria-hidden="true">
                  <ArrowRight className="size-4 text-slate-400" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Bagian B: Stepper Interaktif Siklus 4 Tahap & Gerbang HITL */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
              Cara Kerja Agen
            </p>
            <h3 className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Klik tiap tahap untuk melihat batas kerja AI &amp; Manusia
            </h3>
          </div>
          <span className="rounded-full bg-safe-50 px-3 py-1 text-xs font-bold text-safe-700">
            Human-in-the-Loop (HITL)
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Tahapan cara kerja agen AI dan manusia"
          className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {FLOW_STEPS.map((item, idx) => {
            const activeTab = idx === stepIdx;
            const StepIcon = item.icon;
            return (
              <button
                key={item.step}
                type="button"
                role="tab"
                aria-selected={activeTab}
                onClick={() => setStepIdx(idx)}
                className={`relative flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition ${
                  activeTab
                    ? "border-navy-700 bg-navy-50 text-navy-900 ring-2 ring-navy-700/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-navy-200 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${
                    activeTab ? "bg-navy-800 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.step}
                </span>
                <span className="min-w-0 flex-1 truncate text-xs font-bold sm:text-sm">
                  {item.short}
                </span>
                <StepIcon
                  className={`size-4 shrink-0 ${activeTab ? "text-navy-700" : "text-slate-400"}`}
                  aria-hidden
                />
                {activeTab && (
                  <span
                    className="pointer-events-none absolute inset-x-4 bottom-0 border-b-[3px] border-navy-700"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-navy-100 bg-navy-50/55 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-700">
              <Bot className="size-4" aria-hidden />
              Kerja Otonom AI
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.ai}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-safe-50/65 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-safe-700">
              <CheckCircle2 className="size-4" aria-hidden />
              Kendali Manusia (HITL)
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.human}</p>
          </div>
        </div>

        {/* Bar Aksi Kontekstual Interaktif di Bawah Stepper */}
        {(stepIdx === 0 || stepIdx === 1) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3">
            <p className="text-xs font-bold text-slate-700 sm:text-sm">
              {stepIdx === 0
                ? `Modal aktif saat ini: ${fuelLiters} L solar & ${iceKg} kg es batu.`
                : `AI menyaring ombak Open-Meteo & memilih ${active.zone.code} (${active.zone.name}).`}
            </p>
            <a
              href="#simulasi"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
            >
              <ArrowUp className="size-3.5" aria-hidden />
              Ubah di Simulasi Atas
            </a>
          </div>
        )}

        {stepIdx === 2 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-warn-50/75 px-4 py-3">
            <p className="text-xs font-bold text-slate-800 sm:text-sm">
              {hitlApproved
                ? `✓ Disetujui! Ceklis bekal dibuat & laporan ${active.zone.code} dikirim ke Posko Telegram.`
                : "Agen berhenti di sini menunggu persetujuan nakhoda:"}
            </p>
            <button
              type="button"
              onClick={() => setHitlApproved((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                hitlApproved
                  ? "border border-safe-500 bg-safe-50 text-safe-700 hover:bg-emerald-100"
                  : "bg-[#ff6d00] text-[#0e1636] shadow-xs hover:brightness-105"
              }`}
            >
              {hitlApproved ? "Reset Simulasi Izin" : "HITL: Setujui Rencana →"}
            </button>
          </div>
        )}

        {stepIdx === 3 && (
          <div className="mt-3 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center">
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-slate-900">
                {checkedIn
                  ? "✓ KM Bahari 02 Check-In Selamat! Estimasi profit zona ikut terkalibrasi."
                  : "Coba geser slider Check-In ke kanan saat kapal bersandar:"}
              </p>
            </div>
            <div className="flex min-w-[240px] items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={checkInProgress}
                aria-valuetext={checkedIn ? "Bersandar" : `${checkInProgress}% perjalanan`}
                onChange={(e) => setCheckInProgress(Number(e.target.value))}
                aria-label="Simulasi geser slider Check-In selesai melaut"
                className="jn-range flex-1"
                style={{ "--slider-progress": `${checkInProgress}%` } as CSSProperties}
              />
              <span className="w-20 text-right text-xs font-bold text-safe-700">
                {checkedIn ? "Bersandar" : "Melaut"}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
