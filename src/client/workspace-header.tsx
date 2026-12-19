"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, Compass, Home } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";
import { useJalaNusaState } from "@/client/lib/jalanusa-store";
import { ProfileSwitcher } from "./profile-switcher";

export function WorkspaceHeader() {
  const pathname = usePathname();
  const state = useJalaNusaState();

  const hasTrip = Boolean(state.activeTrip);
  const isOverdue = state.activeTrip?.status === "OVERDUE_ALARM";

  const tabs = [
    {
      href: "/",
      label: "Beranda",
      icon: Home,
      active: pathname === "/",
    },
    {
      href: "/perencana",
      label: "1. Perencana",
      icon: Compass,
      active: pathname.startsWith("/perencana"),
    },
    {
      href: "/pelayaran",
      label: "2. Pelayaran & Check-In",
      shortLabel: "2. Pelayaran",
      icon: Anchor,
      active: pathname.startsWith("/pelayaran"),
      badge: isOverdue ? "Darurat" : hasTrip ? "Aktif" : undefined,
      badgeTone: isOverdue ? "danger" : "safe",
    },
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-2.5 px-4 py-3 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-12">
        {/* Baris Atas: Brand + Status Posko + Switcher Role */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5" aria-label="JalaNusa beranda">
              <JalaNusaLogo size={38} className="shrink-0 shadow-xs" />
              <span className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                JalaNusa
              </span>
            </Link>

            <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full bg-safe-50 px-2.5 py-1 text-[11px] font-semibold text-safe-700 sm:inline-flex">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-safe-500 opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-safe-700" />
              </span>
              Posko Dermaga Terhubung
            </span>
          </div>

          <div className="lg:hidden">
            <ProfileSwitcher />
          </div>
        </div>

        {/* Baris Navigasi 3 Halaman */}
        <nav
          aria-label="Navigasi workspace 3 halaman"
          className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1 lg:flex lg:items-center"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-2 text-[11.5px] font-bold transition sm:px-3.5 sm:text-xs ${
                  tab.active
                    ? "bg-white text-navy-800 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden />
                {"shortLabel" in tab && tab.shortLabel ? (
                  <>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </>
                ) : (
                  <span className="truncate">{tab.label}</span>
                )}
                {"badge" in tab && tab.badge && (
                  <span
                    className={`hidden rounded-full px-1.5 py-0.5 text-[10px] font-extrabold sm:inline-block ${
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

        <div className="hidden lg:block">
          <ProfileSwitcher />
        </div>
      </div>
    </header>
  );
}
