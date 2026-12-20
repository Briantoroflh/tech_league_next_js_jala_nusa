"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Compass, Menu, ShieldCheck, X } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";
import { useLandingDemo } from "./landing-demo-context";

const navLinks = [
  { id: "simulasi", href: "#simulasi", label: "Simulasi" },
  { id: "alur-peran", href: "#alur-peran", label: "Cara Kerja" },
  { id: "keselamatan", href: "#keselamatan", label: "Keselamatan" },
] as const;

export function SiteHeader() {
  const { role, setRole } = useLandingDemo();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);

      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0);

      const probeY = y + 160;
      let current = "";
      for (const item of navLinks) {
        const el = document.getElementById(item.id);
        if (el && el.offsetTop <= probeY) {
          current = item.id;
        }
      }
      setActiveId(current);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setMenuOpen(false);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };

    onScroll();
    const raf = requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("hashchange", onScroll);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("hashchange", onScroll);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  const currentRoleLabel =
    role === "nakhoda" ? "Pak Budi (KM Bahari 02)" : "Petugas Posko";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        scrolled
          ? "border-b border-slate-200/85 bg-white/95 text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl"
          : "border-b border-white/12 bg-[#081333]/75 text-white backdrop-blur-xl"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4 px-4 py-2.5 sm:px-8 lg:px-10">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#ff6d00]"
          aria-label="JalaNusa beranda"
        >
          <JalaNusaLogo
            size={36}
            className="shrink-0 shadow-sm shadow-navy-950/25 transition-transform hover:scale-105"
          />
          <span className="text-lg font-extrabold tracking-tight sm:text-xl">
            JalaNusa
          </span>
        </Link>

        {/* Navigasi Utama Desktop (3 link ringkas tanpa badge ramai) */}
        <nav
          aria-label="Navigasi utama"
          className="hidden items-center gap-1 lg:flex"
        >
          {navLinks.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? "location" : undefined}
                className={`relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6d00] ${
                  active
                    ? scrolled
                      ? "bg-navy-50 text-navy-900"
                      : "bg-white/14 text-white"
                    : scrolled
                      ? "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-3 bottom-1 border-b-2 ${
                      scrolled ? "border-navy-700" : "border-[#ffa94d]"
                    }`}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Aksi Kanan: Pemilih Peran Demo + CTA Workspace */}
        <div className="flex items-center gap-2.5">
          <div ref={profileRef} className="relative hidden md:block">
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6d00] ${
                scrolled
                  ? "border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
                  : "border-white/20 bg-white/10 text-white hover:bg-white/18"
              }`}
            >
              <span className="grid size-6 shrink-0 place-items-center rounded-lg bg-[#ff6d00] text-[#0e1636]">
                {role === "nakhoda" ? (
                  <Compass className="size-3.5" aria-hidden />
                ) : (
                  <ShieldCheck className="size-3.5" aria-hidden />
                )}
              </span>
              <span className="max-w-36 truncate font-bold">{currentRoleLabel}</span>
              <ChevronDown
                className={`size-3.5 opacity-75 transition-transform ${profileOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>

            {profileOpen && (
              <div
                role="menu"
                aria-label="Pilih peran demo"
                className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-800 shadow-xl shadow-navy-950/15"
              >
                <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Mode Demo Tanpa Login
                </p>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={role === "nakhoda"}
                  onClick={() => {
                    setRole("nakhoda");
                    setProfileOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    role === "nakhoda"
                      ? "bg-navy-50 text-navy-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <Compass className="size-4 shrink-0 text-navy-700" aria-hidden />
                  <div>
                    <span className="block">Pak Budi · KM Bahari 02</span>
                    <span className="block text-[11px] font-normal text-slate-500">
                      Nakhoda (atur modal &amp; izin melaut)
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={role === "petugas"}
                  onClick={() => {
                    setRole("petugas");
                    setProfileOpen(false);
                  }}
                  className={`mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-bold transition ${
                    role === "petugas"
                      ? "bg-navy-50 text-navy-800"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <ShieldCheck className="size-4 shrink-0 text-safe-700" aria-hidden />
                  <div>
                    <span className="block">Petugas Dermaga</span>
                    <span className="block text-[11px] font-normal text-slate-500">
                      Posko Pelabuhanratu (pantau Telegram)
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

          <Link
            href="/dashboard"
            className="group inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-[#ff6d00] px-4 py-2 text-xs font-extrabold text-[#0e1636] shadow-md shadow-orange-600/20 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ff6d00] sm:text-sm"
          >
            <span>Buka Aplikasi</span>
            <ArrowRight
              className="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            className={`grid size-10 place-items-center rounded-xl border transition lg:hidden ${
              scrolled
                ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                : "border-white/25 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Menu Mobile */}
      {menuOpen && (
        <div
          className={`border-t px-4 py-3 lg:hidden ${
            scrolled
              ? "border-slate-200 bg-white text-slate-900"
              : "border-white/15 bg-[#081333]/95 text-white backdrop-blur-xl"
          }`}
        >
          <nav aria-label="Menu mobile" className="grid grid-cols-3 gap-2">
            {navLinks.map((item) => {
              const active = activeId === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`min-h-11 flex items-center justify-center rounded-xl px-2 py-2 text-center text-xs font-bold transition ${
                    active
                      ? "bg-white text-navy-900"
                      : scrolled
                        ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-current/15 bg-black/10 p-1">
            <button
              type="button"
              onClick={() => setRole("nakhoda")}
              className={`min-h-9 flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                role === "nakhoda"
                  ? "bg-[#ff6d00] text-[#0e1636]"
                  : "text-current opacity-75"
              }`}
            >
              Nakhoda (KM Bahari 02)
            </button>
            <button
              type="button"
              onClick={() => setRole("petugas")}
              className={`min-h-9 flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                role === "petugas"
                  ? "bg-[#ff6d00] text-[#0e1636]"
                  : "text-current opacity-75"
              }`}
            >
              Petugas Posko
            </button>
          </div>
        </div>
      )}

      {/* Garis Progres Scroll */}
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
