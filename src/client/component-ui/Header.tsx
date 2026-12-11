"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bell, Moon, Sun, Sunrise, Sunset } from "lucide-react";
import headerImage from "@/assets/header.png";
import { JalaNusaLogo } from "@/components/brand/jalanusa-logo";
import { WORKSPACE_NAV } from "@/client/component-ui/Sidebar";
import {
  useWorkspaceTime,
  type DayPhase,
} from "@/client/component-client/WorkspaceTimeProvider";

const PHOTO_STYLE_BY_PHASE: Record<DayPhase, string> = {
  pagi: "brightness-[0.95] saturate-[1.12] contrast-[1.04]",
  siang: "brightness-[1.03] saturate-[1.08] hue-rotate-[-8deg]",
  sore: "brightness-[0.84] saturate-[1.38] sepia-[0.20] hue-rotate-[-14deg]",
  malam: "brightness-[0.30] contrast-[1.28] saturate-[0.65] hue-rotate-[14deg]",
};

const VEIL_BY_PHASE: Record<DayPhase, string> = {
  pagi: "bg-linear-to-r from-[#11245b]/88 via-[#1f3c8f]/50 to-[#0e1d4a]/40",
  siang: "bg-linear-to-r from-[#13307a]/82 via-[#1d4ea8]/42 to-[#0f2966]/38",
  sore: "bg-linear-to-r from-[#1a1f52]/88 via-[#6b2d5b]/48 to-[#271845]/52",
  malam: "bg-linear-to-r from-[#070f2b]/92 via-[#0d1c48]/68 to-[#06102d]/76",
};

const PHASE_BUTTONS: { id: DayPhase; label: string; Icon: typeof Sun }[] = [
  { id: "pagi", label: "Pagi", Icon: Sunrise },
  { id: "siang", label: "Siang", Icon: Sun },
  { id: "sore", label: "Senja", Icon: Sunset },
  { id: "malam", label: "Malam", Icon: Moon },
];

export default function Header({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { phase, isAuto, setManualPhase, resetToAuto } = useWorkspaceTime();

  return (
    <header className="relative flex min-h-24 flex-wrap items-center gap-x-4 gap-y-2.5 overflow-hidden border-b border-navy-800/35 bg-[#0e1d4a] px-4 py-3.5 text-white shadow-xs sm:px-6">
      {/* Lapisan Foto Kapal KM Bahari 02 & Langit Adaptif Pagi/Siang/Senja/Malam */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <Image
          src={headerImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className={`object-cover object-[center_44%] transition-all duration-700 ${PHOTO_STYLE_BY_PHASE[phase]}`}
        />

        {/* Veil keterbacaan teks & gradasi atmosfer fase */}
        <div
          className={`absolute inset-0 transition-all duration-700 ${VEIL_BY_PHASE[phase]}`}
        />

        {/* Aura matahari hangat saat Pagi & Senja */}
        {(phase === "pagi" || phase === "sore") && (
          <div
            className="absolute inset-0 transition-opacity duration-700"
            style={{
              background:
                phase === "pagi"
                  ? "radial-gradient(circle at 20% 62%, rgba(255, 200, 110, 0.30), transparent 44%)"
                  : "radial-gradient(circle at 20% 62%, rgba(255, 118, 62, 0.36), transparent 46%)",
            }}
          />
        )}

        {/* Suasana Malam: meredupkan pendar matahari + bulan bersinar, bintang & lampu kabin kapal */}
        {phase === "malam" && (
          <div className="absolute inset-0 transition-opacity duration-700">
            {/* Tutup pendaran matahari siang di horizon kiri */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 18% 58%, rgba(8, 17, 46, 0.90) 0%, rgba(8, 17, 46, 0.45) 26%, transparent 52%)",
              }}
            />
            {/* Pantulan lembut cahaya bulan di permukaan laut */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 32% 72%, rgba(191, 219, 254, 0.18) 0%, transparent 36%)",
              }}
            />
            {/* Bintang berkelip di langit malam (preserveAspectRatio slice agar tetap proporsional) */}
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
            >
              <g fill="#f8fafc">
                <circle cx="95" cy="22" r="1.4" opacity="0.8" />
                <circle cx="165" cy="14" r="1.1" opacity="0.65" />
                <circle cx="245" cy="29" r="1.5" opacity="0.85" />
                <circle cx="315" cy="16" r="1" opacity="0.7" />
                <circle cx="430" cy="21" r="1.6" opacity="0.9" />
                <circle cx="520" cy="11" r="1.2" opacity="0.6" />
                <circle cx="620" cy="25" r="1.4" opacity="0.75" />
                <circle cx="725" cy="14" r="1.5" opacity="0.85" />
                <circle cx="885" cy="18" r="1.2" opacity="0.7" />
                <circle cx="975" cy="28" r="1.4" opacity="0.8" />
                <circle cx="1090" cy="15" r="1.3" opacity="0.75" />
              </g>
            </svg>
            {/* Bulan purnama CSS bulat presisi di semua ukuran layar */}
            <div className="pointer-events-none absolute left-[34%] top-2.5 sm:left-[31%] sm:top-3">
              <div className="relative flex size-6 items-center justify-center rounded-full bg-linear-to-br from-white via-slate-100 to-sky-200 shadow-[0_0_22px_rgba(191,219,254,0.75)] sm:size-7">
                <span className="absolute left-1.5 top-1.5 size-1.5 rounded-full bg-slate-300/60" />
                <span className="absolute bottom-1.5 right-1.5 size-2 rounded-full bg-slate-300/45" />
              </div>
            </div>
            {/* Sorot lampu hangat pada siluet kapal di sisi kanan */}
            <div
              className="absolute right-[26%] top-[44%] size-6 rounded-full bg-amber-200/45 blur-md"
            />
          </div>
        )}
      </div>

      {/* Pintasan logo mobile saat sidebar disembunyikan */}
      <Link
        href="/"
        aria-label="Kembali ke Halaman Depan JalaNusa"
        className="relative z-10 inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-2 py-1.5 backdrop-blur-xs transition hover:bg-white/20 lg:hidden"
      >
        <JalaNusaLogo className="size-7 rounded-lg" />
        <ArrowLeft size={14} className="text-sky-100" />
      </Link>

      <div className="relative z-10 order-3 flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 sm:order-none sm:w-auto sm:flex-1">
        {children}
      </div>

      <div className="relative z-10 order-2 ml-auto flex shrink-0 items-center gap-2 sm:order-none sm:gap-2.5">
        {/* Pengalih cepat suasana Pagi / Siang / Senja / Malam */}
        <div
          className="hidden items-center gap-0.5 rounded-full border border-white/20 bg-navy-950/55 p-0.5 backdrop-blur-md md:inline-flex"
          role="group"
          aria-label="Pratinjau waktu langit"
        >
          {PHASE_BUTTONS.map(({ id, label, Icon }) => {
            const active = phase === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setManualPhase(id)}
                title={`Tampilkan suasana ${label}`}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-bold transition ${
                  active
                    ? "bg-white text-navy-900 shadow-xs"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={12} />
                <span className="hidden xl:inline">{label}</span>
              </button>
            );
          })}
          {!isAuto && (
            <button
              type="button"
              onClick={resetToAuto}
              title="Kembali ikuti jam WIB otomatis"
              className="rounded-full px-2 py-1 text-[10px] font-bold text-amber-200 transition hover:bg-white/10"
            >
              Auto
            </button>
          )}
        </div>

        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-navy-950/45 px-3 py-1.5 text-[11px] font-semibold text-white/95 backdrop-blur-xs transition hover:bg-white/20 xl:inline-flex"
        >
          <ArrowLeft size={13} />
          Beranda
        </Link>

        <button
          type="button"
          aria-label="Notifikasi, 2 belum dibaca"
          className="relative rounded-full border border-white/20 bg-navy-950/45 p-2 backdrop-blur-xs transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Bell size={18} />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6d00] text-[10px] font-extrabold text-[#0e1636]">
            2
          </span>
        </button>

        <Link
          href="/profil-kapal"
          aria-label="Profil Kapal KM Bahari 02"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/45 bg-[#ff6d00] text-xs font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105"
        >
          KB
        </Link>
      </div>

      {/* Navigasi Mobile terintegrasi di dalam Header (tanpa menutupi kartu saat scroll) */}
      <nav
        aria-label="Navigasi mobile"
        className="relative z-10 order-4 flex w-full items-center gap-1.5 overflow-x-auto border-t border-white/15 pt-2.5 lg:hidden"
      >
        {WORKSPACE_NAV.map(({ href, shortLabel, Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                active
                  ? "bg-white text-navy-900 shadow-xs"
                  : "border border-white/15 bg-navy-950/45 text-sky-100/95 backdrop-blur-xs hover:bg-white/15"
              }`}
            >
              <Icon
                className={`size-3.5 shrink-0 ${
                  active ? "text-[#ff6d00]" : "text-sky-200"
                }`}
              />
              <span>{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
