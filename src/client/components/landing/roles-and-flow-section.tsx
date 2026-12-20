"use client";

import { useEffect, useState, type CSSProperties } from "react";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BellRing,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Copy,
  Cpu,
  Fuel,
  Map,
  MessageCircle,
  Pause,
  Play,
  Sailboat,
  Send,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

const FLOW_STEPS = [
  {
    step: "01",
    short: "Modal & Kapal",
    icon: Wallet,
    ai: "Hitung solar & es, lalu gambar jangkauan kapal di peta.",
    nakhoda: "Geser jumlah solar & es sesuai stok kapal.",
    petugas: "Bantu catat modal bila HP nakhoda bermasalah.",
  },
  {
    step: "02",
    short: "Ombak & Harga",
    icon: Map,
    ai: "Cek ombak & harga TPI, lalu blokir zona bahaya (>1,8 m).",
    nakhoda: "Pilih zona aman yang paling cuan sebelum jalan.",
    petugas: "Pastikan kapal hanya berangkat ke zona aman.",
  },
  {
    step: "03",
    short: "Izin & Lapor",
    icon: ClipboardCheck,
    ai: "Tunggu izin nakhoda, lalu kirim jadwal ke Telegram Posko.",
    nakhoda: "Klik Setujui & salin kabar keberangkatan ke WA keluarga.",
    petugas: "Terima jadwal kapal otomatis di 1 grup Telegram.",
  },
  {
    step: "04",
    short: "GPS & Pulang",
    icon: Anchor,
    ai: "Simpan GPS terakhir; kirim alarm jika telat >90 menit.",
    nakhoda: "Geser Lapor Pulang saat bersandar & catat hasil.",
    petugas: "Terima status sandar, atau GPS terakhir jika telat.",
  },
] as const;

export function RolesAndFlowSection() {
  const { role, setRole, fuelLiters, iceKg, active } = useLandingDemo();
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [hitlApproved, setHitlApproved] = useState(false);
  const [waCopied, setWaCopied] = useState(false);
  const [checkInProgress, setCheckInProgress] = useState(15);

  useEffect(() => {
    if (!autoPlay) return;
    const id = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % FLOW_STEPS.length);
    }, 4000);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const activeStep = FLOW_STEPS[stepIdx];
  const checkedIn = checkInProgress >= 92;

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
    <section
      id="alur-peran"
      aria-labelledby="flow-title"
      className="jn-scroll-reveal scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7"
    >
      {/* Header Terpadu + Kontrol Putar Otomatis + Pemilih Peran */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
            Cara Kerja Visual · 1 Layar untuk 2 Peran
          </p>
          <h2
            id="flow-title"
            className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Alur Jelas dari Dermaga Sampai Pulang
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {role === "nakhoda"
              ? "Pilih langkah 01–04 untuk melihat tugas nakhoda dan bantuan otomatis sistem."
              : "Pilih langkah 01–04 untuk melihat tugas petugas posko lewat grup Telegram."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            aria-label={autoPlay ? "Jeda animasi alur kerja" : "Putar animasi alur kerja"}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
          >
            {autoPlay ? (
              <>
                <Pause className="size-3.5" aria-hidden />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="size-3.5" aria-hidden />
                <span>Putar Otomatis</span>
              </>
            )}
          </button>

          <div
            role="tablist"
            aria-label="Pilih sudut pandang peran pengguna"
            className="inline-flex rounded-2xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === "nakhoda"}
              onClick={() => setRole("nakhoda")}
              className={`relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                role === "nakhoda"
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Compass className="size-4" aria-hidden />
              <span>Nakhoda</span>
              {role === "nakhoda" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 bottom-0.5 border-b-2 border-navy-700"
                />
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={role === "petugas"}
              onClick={() => setRole("petugas")}
              className={`relative inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                role === "petugas"
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ShieldCheck className="size-4" aria-hidden />
              <span>Petugas Dermaga</span>
              {role === "petugas" && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 bottom-0.5 border-b-2 border-navy-700"
                />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Stepper 4 Tahap dengan Progress Bar Aktif */}
      <div
        role="tablist"
        aria-label="Tahapan cara kerja sistem dan pengguna"
        className="mt-5 flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0"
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
              onClick={() => {
                setStepIdx(idx);
                setAutoPlay(false);
              }}
              className={`relative flex min-w-[165px] shrink-0 items-center gap-2.5 overflow-hidden rounded-2xl border px-3.5 py-3 text-left transition sm:min-w-0 ${
                activeTab
                  ? "border-navy-700 bg-navy-50 text-navy-900"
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
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] origin-left bg-navy-700"
                  style={{
                    animation: autoPlay ? "jn-progress-fill 4s linear both" : "none",
                  }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Panggung Visual Animasi + Ringkasan 2 Kolom Ringkas */}
      <div key={stepIdx} className="jn-anim-enter mt-4 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        {/* KIRI: Ilustrasi Animasi Bergerak (Tanpa Banyak Baca Teks) */}
        <div className="flex items-center justify-center rounded-2xl border border-navy-100 bg-linear-to-br from-[#0c1a42] via-[#13265e] to-[#1a3782] p-4 text-white">
          <StepVisualStage
            stepIdx={stepIdx}
            fuelLiters={fuelLiters}
            iceKg={iceKg}
            zoneCode={active.zone.code}
            netProfit={active.result.netProfit}
            hitlApproved={hitlApproved}
            checkedIn={checkedIn}
          />
        </div>

        {/* KANAN: 2 Poin Super Singkat (Sistem vs Peran) */}
        <div className="flex flex-col justify-between gap-3">
          <div className="rounded-2xl border border-navy-100 bg-navy-50/55 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-700">
              <Cpu className="size-4" aria-hidden />
              Otomatis Sistem
            </span>
            <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-800">
              {activeStep.ai}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/70 bg-safe-50/65 p-4">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-safe-700">
              <CheckCircle2 className="size-4" aria-hidden />
              {role === "nakhoda" ? "Tugas Nakhoda" : "Tugas Petugas Posko"}
            </span>
            <p className="mt-1 text-sm font-semibold leading-relaxed text-slate-800">
              {role === "nakhoda" ? activeStep.nakhoda : activeStep.petugas}
            </p>
          </div>

          {/* Bar Aksi Interaktif per Tahap */}
          {(stepIdx === 0 || stepIdx === 1) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-slate-50 px-4 py-3">
              <span className="text-xs font-bold text-slate-700">
                {stepIdx === 0
                  ? `${fuelLiters} L solar · ${iceKg} kg es`
                  : `${active.zone.code} · Untung ${formatRupiah(active.result.netProfit)}`}
              </span>
              <a
                href="#simulasi"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
              >
                <ArrowUp className="size-3.5" aria-hidden />
                Ubah di Simulasi
              </a>
            </div>
          )}

          {stepIdx === 2 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-warn-50/75 px-4 py-3">
              <button
                type="button"
                onClick={handleQuickCopyWa}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  waCopied
                    ? "border-safe-500 bg-safe-50 text-safe-700"
                    : "border-slate-200 bg-white text-navy-800 hover:bg-slate-50"
                }`}
              >
                {waCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {waCopied ? "WA Tersalin" : "Salin ke WA"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoPlay(false);
                  setHitlApproved((v) => !v);
                }}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                  hitlApproved
                    ? "border border-safe-500 bg-safe-50 text-safe-700 hover:bg-emerald-100"
                    : "bg-[#ff6d00] text-[#0e1636] shadow-xs hover:brightness-105"
                }`}
              >
                {hitlApproved ? "Terkirim ✓ (Ulangi)" : "Simulasi Setujui →"}
              </button>
            </div>
          )}

          {stepIdx === 3 && (
            <div className="flex items-center gap-3 rounded-2xl border border-navy-100 bg-slate-50 px-4 py-2.5">
              <input
                type="range"
                min={0}
                max={100}
                value={checkInProgress}
                aria-valuetext={checkedIn ? "Sudah bersandar" : `${checkInProgress}% perjalanan`}
                onChange={(e) => {
                  setAutoPlay(false);
                  setCheckInProgress(Number(e.target.value));
                }}
                aria-label="Simulasi geser lapor pulang kapal"
                className="jn-range flex-1"
                style={{ "--slider-progress": `${checkInProgress}%` } as CSSProperties}
              />
              <span className="w-24 text-right text-xs font-extrabold text-safe-700">
                {checkedIn ? "Sandar ✓" : "Geser Pulang"}
              </span>
            </div>
          )}

          {/* Navigasi Langkah Sebelumnya / Selanjutnya */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((prev) => (prev === 0 ? FLOW_STEPS.length - 1 : prev - 1));
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Sebelumnya
            </button>
            <span className="text-xs font-bold tabular-nums text-slate-500">
              Langkah {stepIdx + 1} / {FLOW_STEPS.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setAutoPlay(false);
                setStepIdx((prev) => (prev + 1) % FLOW_STEPS.length);
              }}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-navy-800 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-navy-900"
            >
              Selanjutnya
              <ArrowRight className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function StepVisualStage({
  stepIdx,
  fuelLiters,
  iceKg,
  zoneCode,
  netProfit,
  hitlApproved,
  checkedIn,
}: {
  stepIdx: number;
  fuelLiters: number;
  iceKg: number;
  zoneCode: string;
  netProfit: number;
  hitlApproved: boolean;
  checkedIn: boolean;
}) {
  const reachKm = Math.round(fuelLiters * 0.8);

  if (stepIdx === 0) {
    return (
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 p-2">
        <div className="space-y-2.5">
          <div className="jn-anim-float flex items-center gap-2.5 rounded-xl border border-sky-400/30 bg-white/8 px-3 py-2.5">
            <Fuel className="size-4 shrink-0 text-sky-300" aria-hidden />
            <div>
              <p className="text-[11px] font-semibold text-sky-200">Solar</p>
              <p className="text-sm font-extrabold text-white">{fuelLiters} Liter</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 rounded-xl border border-cyan-400/30 bg-white/8 px-3 py-2.5">
            <Snowflake className="size-4 shrink-0 text-cyan-300" aria-hidden />
            <div>
              <p className="text-[11px] font-semibold text-cyan-200">Es Batu</p>
              <p className="text-sm font-extrabold text-white">{iceKg} Kg</p>
            </div>
          </div>
        </div>

        <StageArrow color="sky" />

        <div className="relative flex flex-col items-center justify-center rounded-2xl border border-sky-400/30 bg-sky-500/10 p-4 text-center">
          <span className="relative grid size-12 place-items-center rounded-full bg-sky-500/20 text-[#ffa94d]">
            <span className="jn-anim-radar absolute inset-0 rounded-full border border-sky-400/60" aria-hidden />
            <Sailboat className="jn-anim-bob relative size-6" aria-hidden />
          </span>
          <p className="mt-2 text-xs font-extrabold text-white">Jangkauan {reachKm} km</p>
          <p className="text-[11px] text-sky-200/80">Terpetakan di peta</p>
        </div>
      </div>
    );
  }

  if (stepIdx === 1) {
    return (
      <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 p-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 py-2">
            <ShieldAlert className="size-4 shrink-0 text-rose-300" aria-hidden />
            <div>
              <p className="text-xs font-extrabold text-rose-200">Zona C · Badai</p>
              <p className="text-[11px] text-rose-200/80">Ombak &gt;1,8m diblokir</p>
            </div>
          </div>

          <div className="relative flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/18 px-3 py-2.5">
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
              <span className="jn-anim-radar absolute inset-0 rounded-full bg-emerald-400/40" aria-hidden />
              <Check className="relative size-4" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-extrabold text-white">{zoneCode} · Aman</p>
              <p className="text-[11px] text-emerald-200">Dipilih sistem</p>
            </div>
          </div>
        </div>

        <StageArrow color="emerald" />

        <div className="jn-anim-float rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-center">
          <TrendingUp className="mx-auto size-6 text-emerald-300" aria-hidden />
          <p className="mt-1.5 text-[11px] font-semibold text-emerald-200">Perkiraan Untung</p>
          <p className="mt-0.5 text-base font-extrabold text-white">{formatRupiah(netProfit)}</p>
        </div>
      </div>
    );
  }

  if (stepIdx === 2) {
    return (
      <div className="grid w-full grid-cols-[auto_1fr_minmax(0,1.25fr)] items-center gap-2.5 p-2">
        <div
          className={`rounded-2xl px-4 py-4 text-center shadow-lg transition-colors ${
            hitlApproved ? "bg-emerald-500 text-white" : "bg-[#ff6d00] text-[#0e1636]"
          }`}
        >
          <CheckCircle2 className="mx-auto size-6" aria-hidden />
          <p className="mt-1 text-xs font-extrabold">{hitlApproved ? "Disetujui ✓" : "Setujui →"}</p>
        </div>

        <StageArrow color="amber" />

        <div className="space-y-2.5">
          <div className="jn-anim-float flex items-center gap-2.5 rounded-xl border border-sky-400/30 bg-sky-500/12 px-3 py-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sky-500 text-white">
              <Send className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">Telegram Posko</p>
              <p className="truncate text-[11px] text-sky-200">Jadwal {zoneCode} masuk</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-400/30 bg-emerald-500/12 px-3 py-2.5">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-500 text-white">
              <MessageCircle className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-white">WA Keluarga</p>
              <p className="truncate text-[11px] text-emerald-200">Siap salin 1 klik</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3 p-2">
      <div className="relative rounded-2xl border border-white/15 bg-white/8 p-3.5 text-center">
        <span
          className={`relative mx-auto grid size-10 place-items-center rounded-full ${
            checkedIn ? "bg-emerald-500 text-white" : "bg-sky-500/25 text-sky-200"
          }`}
        >
          <span
            className="jn-anim-radar absolute inset-0 rounded-full border border-emerald-400/50"
            aria-hidden
          />
          <Anchor className="relative size-5" aria-hidden />
        </span>
        <p className="mt-2 text-xs font-extrabold text-white">Dermaga</p>
        <p className="text-[11px] text-sky-200/80">{checkedIn ? "Kapal sandar ✓" : "Menunggu pulang"}</p>
      </div>

      <StageArrow color={checkedIn ? "emerald" : "amber"} />

      <div
        className={`rounded-2xl border p-3.5 text-center transition-colors ${
          checkedIn
            ? "border-emerald-400/40 bg-emerald-500/18"
            : "border-amber-400/35 bg-amber-500/15"
        }`}
      >
        <div className="mx-auto flex items-center justify-center gap-1.5">
          <Sailboat className="jn-anim-bob size-5 text-white" aria-hidden />
          {!checkedIn && <BellRing className="size-4 text-amber-300 animate-pulse" aria-hidden />}
        </div>
        <p className="mt-2 text-xs font-extrabold text-white">
          {checkedIn ? "Sudah Sandar ✓" : "GPS Terpantau"}
        </p>
        <p className="text-[11px] text-sky-100/80">
          {checkedIn ? "Alarm dimatikan" : "Siaga telat >90m"}
        </p>
      </div>
    </div>
  );
}

function StageArrow({ color }: { color: "sky" | "emerald" | "amber" }) {
  const dotClass =
    color === "emerald"
      ? "bg-emerald-400"
      : color === "amber"
        ? "bg-[#ff6d00]"
        : "bg-sky-400";

  return (
    <div className="relative flex h-4 w-full min-w-8 items-center" aria-hidden="true">
      <div className="w-full border-t-2 border-dashed border-white/35" />
      <span
        className={`jn-anim-dot-slide absolute top-1/2 size-2.5 -translate-y-1/2 rounded-full ${dotClass}`}
      />
    </div>
  );
}
