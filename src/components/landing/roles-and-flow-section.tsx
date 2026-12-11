"use client";

import { useState } from "react";
import {
  Anchor,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Map,
  Radio,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";

type RoleTab = "nakhoda" | "petugas";

const ROLE_DATA: Record<
  RoleTab,
  {
    subtitle: string;
    cards: Array<{ icon: typeof Compass; title: string; summary: string }>;
  }
> = {
  nakhoda: {
    subtitle: "90% penggunaan · Di darat sebelum berangkat & pasca-sandar",
    cards: [
      {
        icon: Wallet,
        title: "Atur Modal & Kapal",
        summary: "Tombol +/- solar & es, plus ubah profil kapal mandiri.",
      },
      {
        icon: ClipboardCheck,
        title: "Setujui & Salin WA",
        summary: "Pilih zona cuan, centang bekal, kirim info ke WA keluarga gratis.",
      },
      {
        icon: Anchor,
        title: "Check-In & Profit",
        summary: "Rekam GPS pesisir & isi profit aktual untuk kalibrasi AI.",
      },
    ],
  },
  petugas: {
    subtitle: "1 layar yang sama · Tanpa login atau dashboard admin terpisah",
    cards: [
      {
        icon: UserCheck,
        title: "Dampingi Nakhoda",
        summary: "Bantu input atau tandai kapal kembali jika HP nakhoda mati.",
      },
      {
        icon: Radio,
        title: "Pantau Grup Telegram",
        summary: "Semua jadwal berangkat & pulang masuk ke 1 Grup Posko.",
      },
      {
        icon: ShieldCheck,
        title: "Validator Alarm GPS",
        summary: "Verifikasi di dermaga saat telat pulang sebelum kontak SAR.",
      },
    ],
  },
};

const FLOW_STEPS = [
  {
    step: "01",
    short: "Modal & Kapal",
    icon: Wallet,
    ai: "Memecah input modal menjadi 4 subtugas & menghitung radius jangkauan solar kapal.",
    human: "Nelayan menekan tombol +/- solar & es (atau dibantu Petugas Dermaga).",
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
    short: "Izin HITL",
    icon: ClipboardCheck,
    ai: "Berhenti menunggu izin; setelah disetujui, buat ceklis bekal & lapor Telegram Posko.",
    human: "Nakhoda klik Setujui Rencana & salin ringkasan gratis ke WhatsApp keluarga.",
  },
  {
    step: "04",
    short: "GPS & Check-In",
    icon: Anchor,
    ai: "Simpan Last Known GPS saat sinyal masuk; jika telat 90 menit kirim alarm + link Maps.",
    human: "Nakhoda geser slider Check-In pulang & isi profit aktual (AI belajar mandiri).",
  },
] as const;

export function RolesAndFlowSection() {
  const [role, setRole] = useState<RoleTab>("nakhoda");
  const [stepIdx, setStepIdx] = useState(2); // Default tampilkan gerbang HITL yang paling unik
  const [hitlApproved, setHitlApproved] = useState(false);
  const [checkInProgress, setCheckInProgress] = useState(15);
  const activeRole = ROLE_DATA[role];
  const activeStep = FLOW_STEPS[stepIdx];
  const checkedIn = checkInProgress >= 92;

  return (
    <section id="alur-peran" aria-labelledby="flow-title" className="scroll-mt-24 space-y-6">
      {/* Bagian A: 2 Peran Tanpa Admin Manual */}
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
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">{activeRole.subtitle}</p>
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
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
                role === "nakhoda"
                  ? "bg-navy-700 text-white shadow-xs"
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
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition sm:flex-none sm:text-sm ${
                role === "petugas"
                  ? "bg-navy-700 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="size-4" aria-hidden />
              Petugas Dermaga
            </button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {activeRole.cards.map((card) => (
            <div
              key={card.title}
              className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-navy-700 shadow-xs">
                <card.icon className="size-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">{card.title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{card.summary}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bagian B: Stepper Interaktif Siklus 4 Tahap */}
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
            Human-in-the-Loop
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FLOW_STEPS.map((item, idx) => {
            const active = idx === stepIdx;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => setStepIdx(idx)}
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition ${
                  active
                    ? "border-navy-700 bg-navy-50 text-navy-900 ring-2 ring-navy-700/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-navy-200 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`grid size-8 shrink-0 place-items-center rounded-xl text-xs font-extrabold ${
                    active ? "bg-navy-700 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {item.step}
                </span>
                <span className="truncate text-xs font-bold sm:text-sm">{item.short}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-navy-100 bg-navy-50/60 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-700">
              <Bot className="size-4" aria-hidden />
              Kerja Otonom AI
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.ai}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-safe-50/70 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-safe-700">
              <CheckCircle2 className="size-4" aria-hidden />
              Kendali Manusia (HITL)
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.human}</p>
          </div>
        </div>

        {/* Mini demo interaktif khusus untuk gerbang HITL (03) & Check-In (04) */}
        {stepIdx === 2 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-warn-50/70 px-4 py-3">
            <p className="text-xs font-bold text-slate-800 sm:text-sm">
              {hitlApproved
                ? "✓ Disetujui! Ceklis bekal dibuat & laporan berangkat dikirim ke Posko Telegram."
                : "Agen berhenti di sini menunggu persetujuan nakhoda:"}
            </p>
            <button
              type="button"
              onClick={() => setHitlApproved((v) => !v)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                hitlApproved
                  ? "border border-safe-500 bg-safe-50 text-safe-700 hover:bg-emerald-100"
                  : "bg-[#ff6d00] text-[#0e1636] shadow-xs hover:brightness-105"
              }`}
            >
              {hitlApproved ? "Reset Simulasi Izin" : "Uji Klik Setujui Rencana"}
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
                onChange={(e) => setCheckInProgress(Number(e.target.value))}
                aria-label="Simulasi geser slider Check-In selesai melaut"
                className="h-3 flex-1 cursor-pointer accent-safe-700"
              />
              <span className="w-16 text-right text-xs font-bold text-safe-700">
                {checkedIn ? "Bersandar" : "Melaut"}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
