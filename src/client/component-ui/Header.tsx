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
  PHASE_META,
  useWorkspaceTime,
  type DayPhase,
} from "@/client/component-client/WorkspaceTimeProvider";

const PHOTO_STYLE_BY_PHASE: Record<DayPhase, string> = {
  pagi: "brightness-[0.95] saturate-[1.12] contrast-[1.04]",
  siang: "brightness-[1.03] saturate-[1.08] hue-rotate-[-8deg]",
  sore: "brightness-[0.84] saturate-[1.38] sepia-[0.20] hue-rotate-[-14deg]",
  malam: "brightness-[0.38] contrast-[1.22] saturate-[0.70] hue-rotate-[14deg]",
};

const VEIL_BY_PHASE: Record<DayPhase, string> = {
  pagi: "bg-linear-to-r from-[#11245b]/88 via-[#1f3c8f]/50 to-[#0e1d4a]/40",
  siang: "bg-linear-to-r from-[#13307a]/82 via-[#1d4ea8]/42 to-[#0f2966]/38",
  sore: "bg-linear-to-r from-[#1a1f52]/88 via-[#6b2d5b]/48 to-[#271845]/52",
  malam: "bg-linear-to-r from-[#070f2b]/88 via-[#0d1c48]/64 to-[#06102d]/72",
};

const PHASE_BUTTONS: { id: DayPhase; label: string; Icon: typeof Sun }[] = [
  { id: "pagi", label: "Pagi", Icon: Sunrise },
  { id: "siang", label: "Siang", Icon: Sun },
  { id: "sore", label: "Senja", Icon: Sunset },
  { id: "malam", label: "Malam", Icon: Moon },
];

const PHASE_CYCLE: DayPhase[] = ["pagi", "siang", "sore", "malam"];

export default function Header({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { phase, isAuto, setManualPhase, resetToAuto } = useWorkspaceTime();

  const currentPhaseMeta =
    PHASE_BUTTONS.find((item) => item.id === phase) ?? PHASE_BUTTONS[0];
  const MobilePhaseIcon = currentPhaseMeta.Icon;

  const cyclePhase = () => {
    const nextIdx = (PHASE_CYCLE.indexOf(phase) + 1) % PHASE_CYCLE.length;
    setManualPhase(PHASE_CYCLE[nextIdx]);
  };

  return (
    <header className="relative flex min-h-24 flex-wrap items-center gap-x-4 gap-y-3 overflow-hidden border-b border-navy-800/35 bg-[#0e1d4a] px-4 py-3.5 text-white shadow-xs sm:px-6">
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
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 18% 58%, rgba(8, 17, 46, 0.88) 0%, rgba(8, 17, 46, 0.42) 26%, transparent 52%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at 52% 65%, rgba(191, 219, 254, 0.16) 0%, transparent 38%)",
              }}
            />
            <svg
              viewBox="0 0 1200 120"
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 h-full w-full"
            >
              <g fill="#f8fafc">
                <circle cx="95" cy="18" r="1.1" opacity="0.55" />
                <circle cx="245" cy="14" r="1.0" opacity="0.5" />
                <circle cx="540" cy="16" r="1.1" opacity="0.55" />
                <circle cx="725" cy="14" r="1.2" opacity="0.6" />
                <circle cx="885" cy="20" r="1.0" opacity="0.5" />
                <circle cx="1090" cy="15" r="1.1" opacity="0.55" />
              </g>
            </svg>
            {/* Bulan CSS bulat proporsional di sisi kanan-tengah langit atas */}
            <div className="pointer-events-none absolute right-[29%] top-2.5 sm:left-[31%] sm:right-auto sm:top-3">
              <div className="relative flex size-5.5 items-center justify-center rounded-full bg-linear-to-br from-white via-slate-100 to-sky-200 shadow-[0_0_20px_rgba(191,219,254,0.65)] sm:size-6.5">
                <span className="absolute left-1 top-1 size-1 rounded-full bg-slate-300/55" />
                <span className="absolute bottom-1 right-1 size-1.5 rounded-full bg-slate-300/45" />
              </div>
            </div>
            <div
              className="absolute right-[26%] top-[44%] size-6 rounded-full bg-amber-200/45 blur-md"
            />
          </div>
        )}
      </div>

      {/* Baris Atas Mobile: Brand JalaNusa ke Landing Page (kiri) + Kontrol Utilitas (kanan) */}
      <Link
        href="/"
        aria-label="Kembali ke Halaman Depan JalaNusa"
        className="relative z-10 order-1 inline-flex items-center gap-2 rounded-full border border-white/20 bg-navy-950/45 px-2.5 py-1 backdrop-blur-xs transition hover:bg-white/15 lg:hidden"
      >
        <JalaNusaLogo className="size-6 rounded-md" />
        <span className="text-xs font-extrabold tracking-tight text-white">
          JalaNusa
        </span>
      </Link>

      <div className="relative z-10 order-3 flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2.5 sm:order-none sm:w-auto sm:flex-1">
        {children}
      </div>

      <div className="relative z-10 order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:order-none sm:gap-2.5">
        {/* Tombol ganti fase waktu di HP (< md) sejajar dengan Notifikasi & Profil */}
        <button
          type="button"
          onClick={cyclePhase}
          title={`Ubah suasana waktu (saat ini: ${PHASE_META[phase].label})`}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-white/20 bg-navy-950/50 px-2.5 text-[11px] font-bold text-white backdrop-blur-xs transition hover:bg-white/15 md:hidden"
        >
          <MobilePhaseIcon size={13} className="text-amber-200" />
          <span>{PHASE_META[phase].label}</span>
        </button>

        {/* Pengalih cepat suasana Pagi / Siang / Senja / Malam untuk Tablet/Desktop */}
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
          className="relative grid size-8.5 place-items-center rounded-full border border-white/20 bg-navy-950/45 backdrop-blur-xs transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:size-9"
        >
          <Bell size={17} />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6d00] text-[10px] font-extrabold text-[#0e1636]">
            2
          </span>
        </button>

        <Link
          href="/profil-kapal"
          aria-label="Profil Kapal KM Bahari 02"
          className="flex size-8.5 shrink-0 items-center justify-center rounded-full border-2 border-white/45 bg-[#ff6d00] text-[11px] font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105 sm:size-9 sm:text-xs"
        >
          KB
        </Link>
      </div>

      {/* Navigasi Mobile 3x2 simetris di dalam Header (semua menu terlihat utuh tanpa terpotong) */}
      <nav
        aria-label="Navigasi mobile"
        className="relative z-10 order-4 grid w-full grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-navy-950/45 p-1.5 backdrop-blur-xs lg:hidden"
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
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                active
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-sky-100/95 hover:bg-white/12"
              }`}
            >
              <Icon
                className={`size-3.5 shrink-0 ${
                  active ? "text-[#ff6d00]" : "text-sky-200"
                }`}
              />
              <span className="truncate">{shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
