"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Ship } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";
import {
  IconChecklist,
  IconCompass,
  IconDashboard,
  IconHistory,
  IconShip,
  IconWheel,
} from "./sidebar-icons";

export const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Dashboard", shortLabel: "Beranda", Icon: IconDashboard },
  { href: "/perencana", label: "Perencana Melaut", shortLabel: "Rencana", Icon: IconCompass },
  { href: "/pelayaran", label: "Pelayaran Aktif", shortLabel: "Berlayar", Icon: IconShip },
  { href: "/supplies-checklist", label: "Checklist Bekal", shortLabel: "Bekal", Icon: IconChecklist },
  { href: "/riwayat", label: "Riwayat Pelayaran", shortLabel: "Riwayat", Icon: IconHistory },
  { href: "/profil-kapal", label: "Profil Kapal", shortLabel: "Kapal", Icon: IconWheel },
];

function Waves() {
  return (
    <svg
      viewBox="0 0 272 260"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <path
        d="M0 70 C50 20 110 30 170 62 S250 96 272 64 V260 H0 Z"
        fill="#2b57c7"
        opacity=".24"
      />
      <path
        d="M0 96 C60 50 120 92 188 106 S252 96 272 84 V260 H0 Z"
        fill="#2348a8"
        opacity=".32"
      />
      <path
        d="M0 128 C56 96 118 134 190 142 S250 132 272 120 V260 H0 Z"
        fill="#1a3787"
        opacity=".48"
      />
      <path
        d="M0 168 C60 144 120 176 190 184 S252 174 272 164 V260 H0 Z"
        fill="#122764"
        opacity=".64"
      />
      <path
        d="M0 200 C64 184 130 206 196 210 S256 204 272 198 V260 H0 Z"
        fill="#0d1d4d"
        opacity=".78"
      />
      <path
        d="M0 96 C60 50 120 92 188 106 S252 96 272 84"
        fill="none"
        stroke="#7cb2ff"
        strokeOpacity=".28"
        strokeWidth="1.5"
      />
      <path
        d="M0 128 C56 96 118 134 190 142 S250 132 272 120"
        fill="none"
        stroke="#7cb2ff"
        strokeOpacity=".22"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const mobileItems = WORKSPACE_NAV.slice(0, 5);

  return (
    <nav
      aria-label="Bottom menu navigasi mobile"
      className="sticky bottom-0 z-40 mt-auto w-full border-t border-navy-100 bg-white/95 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-4px_20px_rgba(14,22,54,0.08)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1">
        {mobileItems.map(({ href, shortLabel, Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active
                    ? "bg-navy-50 text-navy-800"
                    : "text-muted hover:bg-slate-50 hover:text-ink"
                }`}
              >
                <span
                  className={`grid size-6.5 place-items-center rounded-lg transition ${
                    active ? "bg-navy-700 text-white shadow-xs" : "text-muted"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{shortLabel}</span>
                {active && (
                  <span
                    className="absolute top-1 right-2 h-1.5 w-1.5 rounded-full bg-[#ff6d00]"
                    aria-hidden="true"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col overflow-hidden text-white lg:flex"
      style={{
        background:
          "linear-gradient(180deg, #1f3c8f 0%, #162e72 48%, #0e1d4a 100%)",
      }}
    >
      {/* brand */}
      <div className="px-5 pt-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="JalaNusa, kembali ke Halaman Depan"
        >
          <JalaNusaLogo className="h-10 w-10 shrink-0 rounded-xl shadow-md shadow-navy-950/35 ring-1 ring-white/20 transition-transform group-hover:scale-105" />
          <div className="min-w-0">
            <span className="block text-[21px] font-extrabold leading-none tracking-tight">
              JalaNusa
            </span>
            <span className="mt-0.5 block text-[10px] font-semibold tracking-wide text-sky-200/80">
              Pendamping Nakhoda
            </span>
          </div>
        </Link>
        <p className="mt-4 rounded-xl border border-white/10 bg-white/6 px-3 py-2 text-[11.5px] leading-snug text-sky-100/90">
          Melaut Lebih Aman,
          <br />
          <span className="font-bold text-amber-200">Incar Ikan Paling Cuan</span>
        </p>
      </div>

      {/* menu */}
      <nav className="mt-5 px-3" aria-label="Menu utama">
        <ul className="space-y-1">
          {WORKSPACE_NAV.map(({ href, label, Icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    active
                      ? "bg-white text-navy-900 shadow-md shadow-navy-950/25"
                      : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      active ? "text-[#ff6d00]" : "text-sky-200/85"
                    }`}
                  />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  {active && (
                    <span
                      className="h-2 w-2 shrink-0 rounded-full bg-[#ff6d00]"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* gelombang */}
      <div
        className="relative min-h-24 flex-1"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
        }}
      >
        <Waves />
      </div>

      {/* status koneksi */}
      <div className="px-3 pb-3">
        <ul className="space-y-2 rounded-2xl border border-white/12 bg-white/6 px-3 py-2.5 text-[11px] font-semibold backdrop-blur-xs">
          {["Marine API Connected", "Telegram Posko Ready"].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#34d27b] shadow-[0_0_8px_rgba(52,210,123,0.75)]" />
              <span className="truncate">{t}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* profil */}
      <Link
        href="/profil-kapal"
        className="flex items-center gap-2.5 border-t border-white/12 px-3 py-3.5 text-left transition hover:bg-white/8"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ff6d00] text-[#0e1636] shadow-sm ring-2 ring-white/20">
          <Ship size={20} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-extrabold text-white">
            KM Bahari 02
          </span>
          <span className="block truncate text-[11px] text-sky-200/80">
            Pak Budi · Nakhoda
          </span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-sky-200" />
      </Link>
    </aside>
  );
}
