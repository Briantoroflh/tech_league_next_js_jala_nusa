"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronDown, Compass, Menu, ShieldCheck, X } from "lucide-react";
import { JalaNusaLogo } from "@/components/brand/jalanusa-logo";
import { useLandingDemo } from "./landing-demo-context";

const navLinks = [
  { id: "simulasi", href: "#simulasi", label: "Simulasi", badge: "Live", badgeTone: "live" },
  { id: "alur-peran", href: "#alur-peran", label: "Peran & Alur" },
  { id: "keselamatan", href: "#keselamatan", label: "Keselamatan" },
  { id: "status", href: "#status", label: "Status API", badge: "Aktif", badgeTone: "ok" },
] as const;

export function SiteHeader() {
  const { role, setRole } = useLandingDemo();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);

      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0);

      const probeY = y + 150;
      let current = "";
      for (const item of navLinks) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= probeY) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    onScroll();
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
    };
  }, []);

  const currentRoleLabel =
    role === "nakhoda" ? "Pak Budi (KM Bahari 02)" : "Petugas Posko Dermaga";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        scrolled
          ? "border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl"
          : "border-b border-white/12 bg-[#081333]/80 text-white backdrop-blur-xl"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 sm:px-8 lg:px-12">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-2.5"
          aria-label="JalaNusa beranda"
        >
          <JalaNusaLogo
            size={38}
            className="shrink-0 shadow-sm shadow-navy-950/25 transition-transform hover:scale-105"
          />
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight sm:text-xl">
              JalaNusa
            </span>
            <span
              className={`hidden text-[10.5px] font-medium sm:block ${
                scrolled ? "text-slate-500" : "text-sky-100/75"
              }`}
            >
              Pendamping Nakhoda &amp; Posko Dermaga
            </span>
          </div>
        </Link>

        {/* Navigasi Segmented Pill Desktop */}
        <nav
          aria-label="Navigasi utama"
          className={`hidden items-center gap-1 rounded-full border p-1 transition-colors lg:flex ${
            scrolled
              ? "border-slate-200/80 bg-slate-100/90"
              : "border-white/15 bg-white/8"
          }`}
        >
          {navLinks.map((item) => {
            const active = activeId === item.id;
            const hasBadge = "badge" in item;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all xl:text-[13px] ${
                  active
                    ? "bg-white text-navy-900 shadow-xs"
                    : scrolled
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span>{item.label}</span>
                {hasBadge && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${
                      item.badgeTone === "ok"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : active || scrolled
                          ? "bg-emerald-100 text-safe-700"
                          : "bg-sky-400/20 text-sky-200"
                    }`}
                  >
                    <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden />
                    {item.badge}
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Aksi Kanan + Selector Mode Demo + Mobile Toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className={`group inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:px-4 sm:py-2.5 sm:text-sm ${
              scrolled
                ? "bg-navy-700 text-white shadow-sm shadow-navy-900/15 hover:bg-navy-800"
                : "bg-white text-navy-900 shadow-md shadow-navy-950/20 hover:bg-sky-50"
            }`}
          >
            <span>Buka Workspace</span>
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-0.5 sm:size-4"
              aria-hidden
            />
          </Link>

          {/* Pemilih Peran Demo Interaktif (Desktop) */}
          <div className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-left transition ${
                scrolled
                  ? "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/16"
              }`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#ff6d00] text-[#0e1636]">
                {role === "nakhoda" ? (
                  <Compass className="size-3.5" aria-hidden />
                ) : (
                  <ShieldCheck className="size-3.5" aria-hidden />
                )}
              </span>
              <span className="leading-tight">
                <span className="block text-[9.5px] font-semibold uppercase tracking-wider opacity-75">
                  Mode Demo
                </span>
                <span className="block max-w-34 truncate text-[11px] font-bold">
                  {currentRoleLabel}
                </span>
              </span>
              <ChevronDown className="size-3.5 opacity-70" aria-hidden />
            </button>

            {profileOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl shadow-navy-950/15">
                <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Pilih Peran Demo
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRole("nakhoda");
                    setProfileOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                    role === "nakhoda"
                      ? "bg-navy-50 text-navy-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <Compass className="size-4 text-navy-700" />
                  <div>
                    <span className="block">Pak Budi · KM Bahari 02</span>
                    <span className="block text-[10px] font-normal text-slate-500">
                      Nakhoda (90% pemakaian)
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRole("petugas");
                    setProfileOpen(false);
                  }}
                  className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-bold transition ${
                    role === "petugas"
                      ? "bg-navy-50 text-navy-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ShieldCheck className="size-4 text-safe-700" />
                  <div>
                    <span className="block">Petugas Dermaga</span>
                    <span className="block text-[10px] font-normal text-slate-500">
                      Posko Pelabuhanratu
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className={`grid size-9 place-items-center rounded-xl border transition lg:hidden ${
              scrolled
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile Dropdown */}
      {menuOpen && (
        <div
          className={`border-t px-4 py-3 lg:hidden ${
            scrolled
              ? "border-slate-200 bg-white text-slate-900"
              : "border-white/15 bg-[#081333]/95 text-white backdrop-blur-xl"
          }`}
        >
          <nav aria-label="Menu mobile" className="grid grid-cols-2 gap-2">
            {navLinks.map((item) => {
              const active = activeId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                    active
                      ? "bg-white text-navy-900"
                      : scrolled
                        ? "bg-slate-50 text-slate-700 hover:bg-slate-100"
                        : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Toggle Peran Demo di Mobile */}
          <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/15 p-1">
            <button
              type="button"
              onClick={() => setRole("nakhoda")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                role === "nakhoda" ? "bg-[#ff6d00] text-[#0e1636]" : "text-current opacity-75"
              }`}
            >
              Nakhoda (KM Bahari 02)
            </button>
            <button
              type="button"
              onClick={() => setRole("petugas")}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                role === "petugas" ? "bg-[#ff6d00] text-[#0e1636]" : "text-current opacity-75"
              }`}
            >
              Petugas Posko
            </button>
          </div>
        </div>
      )}

      {/* Garis Progres Scroll Halus */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden"
      >
        <div
          className="h-full origin-left bg-gradient-to-r from-[#ff6d00] via-amber-400 to-sky-400 transition-transform duration-75"
          style={{
            transform: `scaleX(${progress})`,
            opacity: scrolled ? 1 : 0,
          }}
        />
      </div>
    </header>
  );
}
