"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Ship } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";
import { useJalaNusaState } from "@/client/lib/jalanusa-store";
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

const HIDDEN_FOR_NELAYAN = new Set(["/pelayaran", "/supplies-checklist"]);
const VISIBLE_FOR_PETUGAS = new Set(["/dashboard", "/profil-kapal"]);

function getVisibleNav(activeRole: "nakhoda" | "petugas") {
  if (activeRole === "petugas") {
    return WORKSPACE_NAV.filter((item) =>
      VISIBLE_FOR_PETUGAS.has(item.href),
    ).map((item) =>
      item.href === "/profil-kapal"
        ? { ...item, label: "Pengelolaan Kapal" }
        : item,
    );
  }
  return WORKSPACE_NAV.filter((item) => !HIDDEN_FOR_NELAYAN.has(item.href));
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const state = useJalaNusaState();
  const navItems = getVisibleNav(state.activeRole);
  const gridColsClass =
    navItems.length <= 2
      ? "grid-cols-2"
      : navItems.length <= 4
        ? "grid-cols-4"
        : "grid-cols-6";

  return (
    <nav
      aria-label="Bottom menu navigasi mobile"
      className="fixed inset-x-0 bottom-0 z-40 w-full border-t border-slate-200/90 bg-white/95 px-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-4px_20px_rgba(14,22,54,0.08)] backdrop-blur-xl lg:hidden"
    >
      <ul className={`mx-auto grid max-w-2xl gap-0.5 ${gridColsClass}`}>
        {navItems.map(({ href, shortLabel, Icon }) => {
          const active =
            href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(href);
          return (
            <li key={href} className="min-w-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-0.5 py-1.5 text-[10px] font-bold leading-none transition sm:text-[11px] ${
                  active
                    ? "bg-navy-50 text-navy-900"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                    active ? "text-[#ff6d00]" : "text-slate-500"
                  }`}
                />
                <span className="max-w-full truncate">{shortLabel}</span>
                {active && (
                  <span
                    className="pointer-events-none absolute inset-x-2.5 bottom-0.5 border-b-2 border-navy-700"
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
  const state = useJalaNusaState();
  const roleShort = state.activeRole === "petugas" ? "Petugas Dermaga" : "Nakhoda";
  const navItems = getVisibleNav(state.activeRole);

  return (
    <aside
      className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto overflow-x-hidden text-white lg:flex xl:w-60"
      style={{
        background:
          "linear-gradient(180deg, #1a3275 0%, #13245a 48%, #0b1636 100%)",
      }}
    >
      {/* brand */}
      <div className="shrink-0 px-4 pt-4 xl:px-5 xl:pt-5">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="JalaNusa, kembali ke Halaman Depan"
        >
          <JalaNusaLogo className="h-9 w-9 shrink-0 rounded-xl shadow-md shadow-navy-950/35 ring-1 ring-white/20 transition-transform group-hover:scale-105 xl:h-10 xl:w-10" />
          <div className="min-w-0">
            <span className="block text-lg font-extrabold leading-none tracking-tight xl:text-[21px]">
              JalaNusa
            </span>
            <span className="mt-0.5 block text-[10px] font-semibold tracking-wide text-sky-200/80">
              {state.activeRole === "petugas"
                ? "Posko Dermaga"
                : "Pendamping Nakhoda"}
            </span>
          </div>
        </Link>
        <p className="mt-3 rounded-xl border border-white/10 bg-white/6 px-3 py-2 text-[11px] leading-snug text-sky-100/90 xl:mt-4">
          Melaut Lebih Aman,
          <br />
          <span className="font-bold text-amber-200">Incar Ikan Paling Cuan</span>
        </p>
      </div>

      {/* menu */}
      <nav className="mt-3.5 shrink-0 px-3 xl:mt-5" aria-label="Menu utama">
        <ul className="space-y-1">
          {navItems.map(({ href, label, Icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white xl:gap-3 xl:py-2.5 ${
                    active
                      ? "bg-white text-navy-900 shadow-md shadow-navy-950/25"
                      : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 xl:h-5 xl:w-5 ${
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

      {/* gelombang fleksibel — mengecil otomatis di layar laptop pendek agar profil tidak terpotong */}
      <div
        className="relative min-h-4 flex-1"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
        }}
      >
        <Waves />
      </div>

      {/* status koneksi sederhana */}
      <div className="shrink-0 px-3 pb-2.5">
        <ul className="space-y-1.5 rounded-2xl border border-white/12 bg-white/6 px-3 py-2 text-[11px] font-semibold backdrop-blur-xs">
          {["Cuaca Laut Terhubung", "Posko Telegram Siap"].map((t) => (
            <li key={t} className="flex items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#34d27b] shadow-[0_0_8px_rgba(52,210,123,0.75)]" />
              <span className="truncate">{t}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* profil */}
      <Link
        href="/profil-kapal"
        className="flex shrink-0 items-center gap-2.5 border-t border-white/12 px-3 py-3 text-left transition hover:bg-white/8"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ff6d00] text-[#0e1636] shadow-sm ring-2 ring-white/20 xl:h-10 xl:w-10">
          <Ship size={18} strokeWidth={2.2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-extrabold text-white">
            {state.vessel.vesselName}
          </span>
          <span className="block truncate text-[11px] text-sky-200/80">
            {state.vessel.captainName.split(" ").slice(0, 2).join(" ")} · {roleShort}
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-sky-200" />
      </Link>
    </aside>
  );
}
