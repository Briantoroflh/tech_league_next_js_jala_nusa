"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Bell } from "lucide-react";
import { JalaNusaLogo } from "@/components/brand/jalanusa-logo";

export default function Header({ children }: { children: ReactNode }) {
  return (
    <header className="relative flex min-h-18 flex-wrap items-center gap-x-4 gap-y-2.5 border-b border-navy-800/30 bg-linear-to-r from-[#0e1d4a] via-[#17327a] to-[#132966] px-4 py-3 text-white shadow-xs sm:px-6">
      {/* Brand Mobile (< lg) */}
      <Link
        href="/"
        aria-label="Kembali ke Halaman Depan JalaNusa"
        className="order-1 inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/10 px-2.5 py-1 transition hover:bg-white/18 lg:hidden"
      >
        <JalaNusaLogo className="size-6 rounded-md" />
        <span className="text-xs font-extrabold tracking-tight text-white">
          JalaNusa
        </span>
      </Link>

      {/* Slot Judul & Konteks Halaman */}
      <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 sm:order-none sm:w-auto sm:flex-1">
        {children}
      </div>

      {/* Utilitas Kanan Ringkas */}
      <div className="order-2 ml-auto flex shrink-0 items-center gap-2 sm:order-none">
        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/95 transition hover:bg-white/18 xl:inline-flex"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Beranda
        </Link>

        <button
          type="button"
          aria-label="Notifikasi, 2 belum dibaca"
          className="relative grid size-9 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Bell size={17} aria-hidden="true" />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6d00] text-[10px] font-extrabold text-[#0e1636]">
            2
          </span>
        </button>

        <Link
          href="/profil-kapal"
          aria-label="Profil Kapal KM Bahari 02"
          className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-[#ff6d00] text-xs font-extrabold text-[#0e1636] shadow-xs transition hover:brightness-105"
        >
          KB
        </Link>
      </div>
    </header>
  );
}
