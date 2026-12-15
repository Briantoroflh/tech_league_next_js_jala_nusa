"use client";

import { useState, type CSSProperties } from "react";
import {
  Anchor,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Copy,
  Cpu,
  Map,
  Radio,
  ShieldCheck,
  UserCheck,
  Wallet,
} from "lucide-react";
import { formatRupiah } from "@/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

const FLOW_STEPS = [
  {
    step: "01",
    short: "Modal & Kapal",
    icon: Wallet,
    ai: "Menghitung biaya solar & es lalu memetakan seberapa jauh kapal sanggup berlayar.",
    human: "Nakhoda menggeser jumlah solar & es (atau dibantu petugas di dermaga).",
  },
  {
    step: "02",
    short: "Ombak & Harga",
    icon: Map,
    ai: "Mengecek tinggi ombak laut dan harga ikan di TPI, lalu menandai zona berbahaya (>1,8 m).",
    human: "Memilih zona aman dan melihat perkiraan untung bersih sebelum berangkat.",
  },
  {
    step: "03",
    short: "Izin Nakhoda",
    icon: ClipboardCheck,
    ai: "Berhenti menunggu izin; setelah disetujui, daftar bekal dibuat dan jadwal dikirim ke Telegram Posko.",
    human: "Nakhoda klik Setujui Rencana & bisa langsung salin info keberangkatan ke WhatsApp keluarga.",
  },
  {
    step: "04",
    short: "GPS & Pulang",
    icon: Anchor,
    ai: "Menyimpan koordinat terakhir kapal. Jika lewat 90 menit belum lapor pulang, alarm dikirim ke Posko.",
    human: "Sesampainya di dermaga, geser tombol Lapor Pulang & catat hasil tangkapan sebenarnya.",
  },
] as const;

export function RolesAndFlowSection() {
  const { role, setRole, fuelLiters, iceKg, active } = useLandingDemo();
  const [stepIdx, setStepIdx] = useState(2); // Default tampilkan langkah Izin Nakhoda (03)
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
            title: "Isi Modal Melaut",
            summary: `KM Bahari 02 • ${fuelLiters} L Solar • ${iceKg} kg Es`,
            action: null,
          },
          {
            num: "02",
            icon: ClipboardCheck,
            title: "Setujui & Kabari Keluarga",
            summary: `Jadwal ${active.zone.code} siap dikirim ke Posko Telegram & WhatsApp`,
            action: "copyWa" as const,
          },
          {
            num: "03",
            icon: Anchor,
            title: "Lapor Sudah Pulang",
            summary: `Estimasi sandar 12:30 WIB • Untung ${formatRupiah(active.result.netProfit)}`,
            action: null,
          },
        ]
      : [
          {
            num: "01",
            icon: UserCheck,
            title: "Bantu Input dari Dermaga",
            summary: "Bisa bantu catatkan modal atau lapor pulang bila HP nakhoda habis baterai",
            action: null,
          },
          {
            num: "02",
            icon: Radio,
            title: "Terima Laporan di Telegram",
            summary: "Jadwal berangkat dan pulang semua kapal masuk ke satu grup Posko",
            action: null,
          },
          {
            num: "03",
            icon: ShieldCheck,
            title: "Cek Alarm Telat Pulang",
            summary: "Terima titik koordinat GPS & tinggi ombak terakhir jika kapal belum kembali",
            action: null,
          },
        ];

  const handleQuickCopyWa = async () => {
    const text = `KM Bahari 02 menuju ${active.zone.code} (${active.zone.name}), modal ${fuelLiters}L solar & ${iceKg}kg es, perkiraan untung bersih ${formatRupiah(active.result.netProfit)}.`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Tetap beri konfirmasi salin jika clipboard dibatasi browser
    }
    setWaCopied(true);
    window.setTimeout(() => setWaCopied(false), 2000);
  };

  return (
    <section id="alur-peran" aria-labelledby="flow-title" className="scroll-mt-24 space-y-6">
      {/* Bagian A: 2 Peran Tanpa Admin Terpisah */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
              Untuk 2 Pengguna · Tanpa Panel Admin Rumit
            </p>
            <h2
              id="flow-title"
              className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
            >
              Satu layar untuk Nakhoda &amp; Petugas Dermaga
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {role === "nakhoda"
                ? "Dipakai nakhoda di darat sebelum berangkat dan sesudah bersandar"
                : "Petugas Posko cukup memantau pesan masuk di Telegram tanpa buka dashboard khusus"}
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
                      {waCopied ? "Tersalin" : "Salin untuk WA"}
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

      {/* Bagian B: Alur Tugas Sistem vs Keputusan Nakhoda */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
              Cara Kerja dari Berangkat sampai Pulang
            </p>
            <h3 className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Klik tiap langkah untuk lihat tugas sistem dan keputusan nakhoda
            </h3>
          </div>
          <span className="rounded-full bg-safe-50 px-3 py-1 text-xs font-bold text-safe-700">
            Keputusan di Tangan Nakhoda
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Tahapan cara kerja sistem dan nakhoda"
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
              <Cpu className="size-4" aria-hidden />
              Dikerjakan Sistem
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.ai}</p>
          </div>
          <div className="rounded-2xl border border-emerald-100 bg-safe-50/65 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-safe-700">
              <CheckCircle2 className="size-4" aria-hidden />
              Diputuskan Nakhoda
            </span>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{activeStep.human}</p>
          </div>
        </div>

        {(stepIdx === 0 || stepIdx === 1) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3">
            <p className="text-xs font-bold text-slate-700 sm:text-sm">
              {stepIdx === 0
                ? `Modal yang diatur saat ini: ${fuelLiters} L solar & ${iceKg} kg es batu.`
                : `Berdasarkan cuaca saat ini, pilihan paling aman adalah ${active.zone.code} (${active.zone.name}).`}
            </p>
            <a
              href="#simulasi"
              className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
            >
              <ArrowUp className="size-3.5" aria-hidden />
              Ubah di Simulasi
            </a>
          </div>
        )}

        {stepIdx === 2 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-warn-50/75 px-4 py-3">
            <p className="text-xs font-bold text-slate-800 sm:text-sm">
              {hitlApproved
                ? `Disetujui — daftar bekal dibuat & jadwal ${active.zone.code} terkirim ke Posko Telegram.`
                : "Laporan belum akan dikirim ke Posko sebelum nakhoda menekan Setujui:"}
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
              {hitlApproved ? "Ulangi Simulasi Persetujuan" : "Setujui Rencana Melaut →"}
            </button>
          </div>
        )}

        {stepIdx === 3 && (
          <div className="mt-3 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center">
            <div className="text-xs sm:text-sm">
              <p className="font-bold text-slate-900">
                {checkedIn
                  ? "KM Bahari 02 tercatat sudah bersandar. Pengingat telat pulang otomatis dimatikan."
                  : "Coba geser ke kanan untuk simulasi lapor pulang di dermaga:"}
              </p>
            </div>
            <div className="flex min-w-[240px] items-center gap-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={checkInProgress}
                aria-valuetext={checkedIn ? "Sudah bersandar" : `${checkInProgress}% perjalanan`}
                onChange={(e) => setCheckInProgress(Number(e.target.value))}
                aria-label="Simulasi geser lapor pulang kapal"
                className="jn-range flex-1"
                style={{ "--slider-progress": `${checkInProgress}%` } as CSSProperties}
              />
              <span className="w-24 text-right text-xs font-bold text-safe-700">
                {checkedIn ? "Sudah Sandar" : "Di Laut"}
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
