"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, Compass, Home } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";
import { useJalaNusaState } from "@/client/lib/jalanusa-store";

export function WorkspaceHeader() {
  const pathname = usePathname();
  const state = useJalaNusaState();

  const hasTrip = Boolean(state.activeTrip);
  const isOverdue = state.activeTrip?.status === "OVERDUE_ALARM";

  const tabs = [
    {
      href: "/perencana",
      label: "1. Rencana Melaut",
      shortLabel: "1. Rencana",
      icon: Compass,
      active: pathname.startsWith("/perencana"),
    },
    {
      href: "/pelayaran",
      label: "2. Pantau & Lapor Pulang",
      shortLabel: "2. Berlayar",
      icon: Anchor,
      active: pathname.startsWith("/pelayaran"),
      badge: isOverdue ? "Telat" : hasTrip ? "Aktif" : undefined,
      badgeTone: isOverdue ? "danger" : "safe",
    },
  ] as const;

  return (
    <header className="sticky top-0 z-30 border-b border-navy-800/30 bg-linear-to-r from-[#0e1d4a] via-[#17327a] to-[#132966] text-white shadow-xs">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
        {/* Baris Atas: Brand Mobile + Status Posko + Switcher Role */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/18 bg-white/10 px-2.5 py-1 transition hover:bg-white/18 lg:hidden"
              aria-label="JalaNusa dashboard"
            >
              <JalaNusaLogo size={24} className="shrink-0 rounded-md" />
              <span className="text-xs font-extrabold tracking-tight text-white">
                JalaNusa
              </span>
            </Link>

            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 sm:inline-flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              Posko Dermaga Terhubung
            </span>
          </div>

          <div className="lg:hidden">
            <span className="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white">
              {state.activeRole === "petugas" ? "Admin Posko" : state.vessel.vesselName}
            </span>
          </div>
        </div>

        {/* Baris Navigasi 2 Langkah Melaut */}
        <nav
          aria-label="Tahapan perjalanan"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-white/15 bg-navy-950/45 p-1 lg:flex lg:items-center"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={tab.active ? "page" : undefined}
                className={`inline-flex min-h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-bold transition sm:px-4 ${
                  tab.active
                    ? "bg-white text-navy-900 shadow-xs"
                    : "text-sky-100/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {"badge" in tab && tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      tab.badgeTone === "danger"
                        ? "bg-danger-50 text-danger-500"
                        : "bg-safe-50 text-safe-700"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/dashboard"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/18"
          >
            <Home className="size-3.5" aria-hidden />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
