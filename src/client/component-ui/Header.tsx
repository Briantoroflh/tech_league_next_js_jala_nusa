import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";
import { JalaNusaLogo } from "@/components/brand/jalanusa-logo";

export default function Header({ children }: { children: ReactNode }) {
  return (
    <header className="relative flex min-h-22 flex-wrap items-center gap-x-4 gap-y-2.5 overflow-hidden border-b border-navy-800/30 bg-linear-to-br from-[#264cb5] via-[#1c398f] to-[#11245b] px-4 py-3.5 text-white shadow-xs sm:px-6">
      {/* Siluet horizon & gelombang halus senada Landing Page */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-14 -top-14 size-56 rounded-full bg-sky-300/15 blur-2xl" />
        <div className="absolute left-1/3 -bottom-24 size-64 rounded-full bg-[#ff6d00]/12 blur-3xl" />
        <svg
          viewBox="0 0 1200 96"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-10 w-full opacity-20"
        >
          <path
            d="M0 44 C180 18 360 72 560 44 C760 16 980 68 1200 36 L1200 96 L0 96 Z"
            fill="#93c5fd"
          />
          <path
            d="M0 64 C220 42 420 84 680 58 C920 34 1060 74 1200 54 L1200 96 L0 96 Z"
            fill="#13245a"
          />
        </svg>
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

      <div className="relative z-10 flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
        {children}
      </div>

      <div className="relative z-10 ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/95 transition hover:bg-white/20 xl:inline-flex"
        >
          <ArrowLeft size={13} />
          Beranda
        </Link>
        <button
          type="button"
          aria-label="Notifikasi, 2 belum dibaca"
          className="relative rounded-full border border-white/15 bg-white/10 p-2 transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Bell size={19} />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6d00] text-[10px] font-extrabold text-[#0e1636]">
            2
          </span>
        </button>
        <Link
          href="/profil-kapal"
          aria-label="Profil Kapal KM Bahari 02"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-[#ff6d00] text-xs font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105"
        >
          KB
        </Link>
      </div>
    </header>
  );
}
