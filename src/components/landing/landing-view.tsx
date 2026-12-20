import Link from "next/link";
import { ArrowRight, Calculator, ShieldCheck, Waves } from "lucide-react";
import { InteractivePlannerPreview } from "./interactive-planner-preview";
import { MaritimeScene } from "./maritime-scene";
import { PlanPreviewCard } from "./plan-preview-card";
import { RolesAndFlowSection } from "./roles-and-flow-section";
import { SafetySection } from "./safety-section";
import { SystemStatus } from "./system-status";

const VALUE_PILLARS = [
  {
    icon: Waves,
    iconClass: "bg-sky-50 text-sky-700",
    title: "1. Hindari Ombak Tinggi",
    desc: "Zona berbahaya (>1,8 m) langsung ditandai merah dan tidak disarankan.",
    href: "#simulasi",
  },
  {
    icon: Calculator,
    iconClass: "bg-safe-50 text-safe-700",
    title: "2. Tahu Untung Sebelum Jalan",
    desc: "Otomatis hitung hasil jual ikan TPI dikurangi biaya solar & es.",
    href: "#simulasi",
  },
  {
    icon: ShieldCheck,
    iconClass: "bg-amber-50 text-[#d95d00]",
    title: "3. Lapor Otomatis ke Posko",
    desc: "Jadwal berangkat & titik GPS terakhir terkirim ke Telegram & siap salin ke WA.",
    href: "#keselamatan",
  },
] as const;

export function LandingView() {
  return (
    <div className="flex flex-col">
      {/* 1. Hero: Penjelasan 10 Detik + Latar Laut 24 Jam */}
      <section aria-labelledby="hero-title" className="w-full">
        <MaritimeScene rightSlot={<PlanPreviewCard />} />
      </section>

      {/* Konten Utama Landing (Ringkas, Terstruktur Jelas) */}
      <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-8 px-4 py-8 sm:gap-10 sm:px-8 sm:py-10 lg:px-10">
        {/* Di Mobile (< lg), Ringkasan 10 Detik tampil tepat di bawah Hero */}
        <div className="lg:hidden">
          <PlanPreviewCard />
        </div>

        {/* Strip Orientasi Cepat: 3 Hal Utama JalaNusa */}
        <section
          aria-label="Tiga manfaat utama JalaNusa"
          className="grid gap-3.5 md:grid-cols-3"
        >
          {VALUE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.title}
                href={item.href}
                className="group flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:-translate-y-0.5 hover:border-navy-200 hover:shadow-sm"
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl ${item.iconClass}`}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-extrabold text-slate-900 group-hover:text-navy-800">
                    {item.title}
                  </h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              </a>
            );
          })}
        </section>

        {/* 2. Lab Interaktif Terpadu (Tab 1: Simulasi Zona & Untung | Tab 2: Pasang Surut Muara) */}
        <InteractivePlannerPreview />

        {/* 3. Alur 4 Tahap Terpadu untuk Nakhoda & Petugas Dermaga */}
        <RolesAndFlowSection />

        {/* 4. Keselamatan Laut (GPS Terakhir + Telegram Posko & WA Keluarga) */}
        <SafetySection />

        {/* 5. Strip Status Integrasi Ringkas + Penutup CTA */}
        <div className="space-y-4">
          <SystemStatus />

          <section
            aria-labelledby="closing-cta-title"
            className="overflow-hidden rounded-3xl border border-navy-800/60 bg-linear-to-r from-[#0b1636] via-[#13245a] to-[#1d3985] p-6 text-white shadow-lg shadow-navy-950/15 sm:p-8"
          >
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-200/90">
                  Sudah Paham Alurnya? · Tanpa Login
                </p>
                <h2
                  id="closing-cta-title"
                  className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl"
                >
                  Langsung coba aplikasi demo KM Bahari 02
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-sky-100/85 sm:text-sm">
                  Semua data contoh sudah terisi. Kamu bisa mencoba merencanakan perjalanan,
                  mengecek daftar bekal, sampai melihat simulasi laporan posko.
                </p>
              </div>
              <div className="flex w-full shrink-0 flex-col gap-2.5 sm:w-auto sm:flex-row">
                <Link
                  href="/perencana"
                  className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl bg-[#ff6d00] px-6 py-3.5 text-sm font-extrabold text-[#0e1636] shadow-lg shadow-orange-600/30 transition hover:-translate-y-0.5 hover:brightness-105 sm:text-[15px]"
                >
                  <span>Mulai dari Perencana</span>
                  <ArrowRight
                    className="size-4.5 shrink-0 transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/18"
                >
                  <span>Lihat Dashboard</span>
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
