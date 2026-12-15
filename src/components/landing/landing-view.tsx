import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { InteractivePlannerPreview } from "./interactive-planner-preview";
import { MaritimeScene } from "./maritime-scene";
import { PlanPreviewCard } from "./plan-preview-card";
import { RolesAndFlowSection } from "./roles-and-flow-section";
import { SafetySection } from "./safety-section";
import { SystemStatus } from "./system-status";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";

export function LandingView() {
  return (
    <div className="flex flex-col">
      {/* 1. Hero Full-Bleed dengan Latar Laut 24 Jam + Cuplikan Rencana Live di Desktop */}
      <section aria-labelledby="hero-title" className="w-full">
        <MaritimeScene rightSlot={<PlanPreviewCard />} />
      </section>

      {/* Konten Landing */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-8 sm:py-10 lg:px-12">
        {/* Di Mobile (< lg), Cuplikan Rencana langsung muncul tepat di bawah Hero */}
        <div className="lg:hidden">
          <PlanPreviewCard />
        </div>

        {/* 2. Simulator Interaktif Pra-Melaut (Slider Modal + Peta Radar + Badai) */}
        <InteractivePlannerPreview />

        {/* 2b. Prakiraan Pasang Surut Air Laut Interaktif 24 Jam */}
        <TideForecastCard />

        {/* 3. 2 Peran & Stepper 4 Tahap Interaktif */}
        <RolesAndFlowSection />

        {/* 4. Keselamatan Last Known GPS Radar + Uji Telegram Posko & Salin WA */}
        <SafetySection />

        {/* 5. Status Integrasi API */}
        <SystemStatus />

        {/* 6. CTA Penutup 1-Klik Bernuansa Deep Midnight Navy */}
        <section className="overflow-hidden rounded-3xl border border-navy-800/60 bg-linear-to-r from-[#0b1636] via-[#13245a] to-[#1d3985] p-6 text-white shadow-lg shadow-navy-950/15 sm:p-8">
          <div className="flex flex-col items-start justify-between gap-5 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-sky-200/80">
                Akun Contoh · Tanpa Login
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Buka halaman perencana KM Bahari 02
              </h2>
              <p className="mt-1.5 text-xs text-sky-100/80 sm:text-sm">
                Atur modal solar &amp; es, cek daftar bekal, sampai simulasi laporan posko.
              </p>
            </div>
            <Link
              href="/planner"
              className="group inline-flex min-h-13 w-full shrink-0 items-center justify-between gap-3 rounded-2xl bg-[#ff6d00] px-6 py-3.5 text-base font-extrabold text-[#0e1636] shadow-lg shadow-orange-600/30 transition hover:-translate-y-0.5 hover:brightness-105 sm:w-auto sm:justify-center"
            >
              <span>Buka Halaman Perencana</span>
              <ArrowRight
                className="size-5 shrink-0 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
