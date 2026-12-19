"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";

const navLinks = [
  { id: "simulasi", href: "#simulasi", label: "Simulasi" },
  { id: "alur-peran", href: "#alur-peran", label: "Peran & Alur" },
  { id: "keselamatan", href: "#keselamatan", label: "Keselamatan" },
  { id: "status", href: "#status", label: "Status API" },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);

      const docH = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docH > 0 ? Math.min(1, Math.max(0, y / docH)) : 0);

      // Tentukan seksi aktif paling bawah yang sudah melewati garis tengah-atas layar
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

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-200 ${
        scrolled
          ? "border-b border-slate-200/80 bg-white/95 text-slate-900 shadow-sm shadow-slate-900/5 backdrop-blur-xl"
          : "border-b border-white/12 bg-[#0b1c47]/45 text-white backdrop-blur-md"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-8 lg:px-12">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setMenuOpen(false)}
          className="flex items-center gap-3"
          aria-label="JalaNusa beranda"
        >
          <JalaNusaLogo
            size={40}
            className="shrink-0 shadow-sm shadow-navy-950/25 transition-transform hover:scale-105"
          />
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight">JalaNusa</span>
              <span
                className={`hidden rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide sm:inline-block ${
                  scrolled ? "bg-navy-50 text-navy-700" : "bg-white/15 text-sky-100"
                }`}
              >
                AI Nelayan
              </span>
            </div>
            <span
              className={`hidden text-[11px] font-medium sm:block ${
                scrolled ? "text-slate-500" : "text-sky-100/80"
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
              : "border-white/18 bg-[#091538]/35"
          }`}
        >
          {navLinks.map((item) => {
            const active = activeId === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
                  active
                    ? scrolled
                      ? "bg-white text-navy-800 shadow-xs"
                      : "bg-white text-navy-900 shadow-xs"
                    : scrolled
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Aksi Kanan & Mobile Toggle */}
        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className={`group inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:px-5 sm:text-sm ${
              scrolled
                ? "bg-navy-700 text-white shadow-sm shadow-navy-900/15 hover:bg-navy-800"
                : "bg-white text-navy-900 shadow-md shadow-navy-950/20 hover:bg-sky-50"
            }`}
          >
            <span>Buka Workspace</span>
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

      {/* Menu Mobile Dropdown */}
      {menuOpen && (
        <div
          className={`border-t px-4 py-3 lg:hidden ${
            scrolled
              ? "border-slate-200 bg-white text-slate-900"
              : "border-white/15 bg-[#0b1c47]/95 text-white backdrop-blur-xl"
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
                      ? scrolled
                        ? "bg-navy-50 text-navy-800"
                        : "bg-white text-navy-900"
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
