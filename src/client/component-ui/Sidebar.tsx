"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, Ship } from "lucide-react";
import Logo from "@/assets/logo-jalanusa.png";
import {
  IconChecklist,
  IconCompass,
  IconDashboard,
  IconHistory,
  IconShip,
  IconWheel,
} from "./SidebarIcons";

const NAV = [
  { href: "/dashboard", label: "Dashboard", Icon: IconDashboard },
  { href: "/planner", label: "Perencana Melaut", Icon: IconCompass },
  { href: "/pelayaran-aktif", label: "Pelayaran Aktif", Icon: IconShip },
  { href: "/supplies-checklist", label: "Checklist Bekal", Icon: IconChecklist },
  { href: "/riwayat", label: "Riwayat Pelayaran", Icon: IconHistory },
  { href: "/profil-kapal", label: "Profil Kapal", Icon: IconWheel },
];

function Waves() {
  return (
    <svg
      viewBox="0 0 272 260"
      preserveAspectRatio="none"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <path
        d="M0 70 C50 20 110 30 170 62 S250 96 272 64 V260 H0 Z"
        fill="#1c5bc0"
        opacity=".28"
      />
      <path
        d="M0 96 C60 50 120 92 188 106 S252 96 272 84 V260 H0 Z"
        fill="#1a54b4"
        opacity=".34"
      />
      <path
        d="M0 128 C56 96 118 134 190 142 S250 132 272 120 V260 H0 Z"
        fill="#12408f"
        opacity=".5"
      />
      <path
        d="M0 168 C60 144 120 176 190 184 S252 174 272 164 V260 H0 Z"
        fill="#0b2d6c"
        opacity=".6"
      />
      <path
        d="M0 200 C64 184 130 206 196 210 S256 204 272 198 V260 H0 Z"
        fill="#0a2760"
        opacity=".7"
      />
      <path
        d="M0 96 C60 50 120 92 188 106 S252 96 272 84"
        fill="none"
        stroke="#3b82e8"
        strokeOpacity=".28"
        strokeWidth="1.5"
      />
      <path
        d="M0 128 C56 96 118 134 190 142 S250 132 272 120"
        fill="none"
        stroke="#3b82e8"
        strokeOpacity=".22"
        strokeWidth="1.5"
      />
      <path
        d="M0 168 C60 144 120 176 190 184 S252 174 272 164"
        fill="none"
        stroke="#3b82e8"
        strokeOpacity=".18"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="sticky top-0 hidden h-screen w-52 shrink-0 flex-col overflow-hidden text-white lg:flex"
      style={{
        background:
          "linear-gradient(180deg,#0b2a66 0%,#0a2257 45%,#091d4a 100%)",
      }}
    >
      {/* brand */}
      <div className="px-5 pt-6">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          aria-label="JalaNusa, kembali ke Halaman Depan"
        >
          <Image
            src={Logo}
            alt="Logo JalaNusa"
            className="h-10 w-auto shrink-0"
          />
          <span className="text-[23px] font-extrabold leading-none tracking-tight">
            JalaNusa
          </span>
        </Link>
        <p className="mt-4 text-[13px] leading-snug text-white/90">
          Melaut Lebih Aman,
          <br />
          Lebih Menguntungkan
        </p>
      </div>

      {/* menu */}
      <nav className="mt-7 px-2" aria-label="Menu utama">
        <ul className="space-y-1.5">
          {NAV.map(({ href, label, Icon }) => {
            const active =
              href === "/dashboard"
                ? pathname === "/dashboard"
                : pathname.startsWith(href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center rounded-xl font-semibold transition
                    gap-3 px-3 py-3 text-[13px]
                    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white
                    ${
                      active
                        ? "bg-[#1a63d8] shadow-[0_6px_18px_rgba(26,99,216,0.35)]"
                        : "text-white/90 hover:bg-white/8"
                    }`}
                >
                  <Icon className="h-6 w-6 shrink-0 text-white" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* gelombang */}
      <div
        className="relative min-h-35 flex-1"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
        }}
      >
        <Waves />
      </div>

      {/* status koneksi */}
      <div className="px-3 pb-4">
        <ul className="space-y-2 rounded-xl border border-white/10 bg-white/4 px-3 py-3 text-[11px] font-semibold">
          {["Marine API Connected", "Telegram Connected"].map((t) => (
            <li key={t} className="flex items-center gap-3">
              <span className="h-3 w-3 rounded-full bg-[#34d27b] shadow-[0_0_10px_rgba(52,210,123,0.7)]" />
              {t}
            </li>
          ))}
        </ul>
      </div>

      {/* profil */}
      <button className="flex items-center gap-2 border-t border-white/10 px-3 py-4 text-left hover:bg-white/5">
        {/* Ganti dengan <Image src="/kapal/bahari-02.jpg" .../> */}
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-sky-300 via-sky-500 to-blue-900 ring-2 ring-white/20">
          <Ship size={21} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs font-extrabold">KM Bahari 02</span>
          <span className="block text-xs text-white/60">Nakhoda</span>
        </span>
        <ChevronRight size={22} className="shrink-0" />
      </button>
    </aside>
  );
}
