"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, CheckCircle2, ClipboardCheck, LogOut, X } from "lucide-react";
import { signOut } from "@/client/auth-client";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";

const SAMPLE_NOTIFS = [
  {
    id: "weather",
    icon: CheckCircle2,
    iconClass: "text-safe-700 bg-safe-50",
    title: "Cuaca Zona B aman",
    desc: "Ombak 0,7 m & angin 8 knot. Cocok untuk melaut pagi ini.",
    time: "Baru saja",
  },
  {
    id: "checklist",
    icon: ClipboardCheck,
    iconClass: "text-amber-700 bg-warn-50",
    title: "Cek sisa bekal kapal",
    desc: "Pastikan jaket pelampung, air minum, dan es sudah masuk sebelum berangkat.",
    time: "Pengingat",
  },
] as const;

export default function Header({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [notifOpen, setNotifOpen] = useState(false);
  const [unread, setUnread] = useState(2);
  const [signingOut, setSigningOut] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  return (
    <header className="relative z-30 flex min-h-16 flex-wrap items-center gap-x-2 gap-y-2.5 border-b border-navy-800/30 bg-linear-to-r from-[#0e1d4a] via-[#17327a] to-[#132966] px-3.5 py-3 text-white shadow-xs sm:px-6">
      {/* Brand Mobile (< lg) */}
      <Link
        href="/"
        aria-label="Kembali ke Halaman Depan JalaNusa"
        className="order-1 inline-flex min-h-8 items-center gap-1.5 rounded-full px-1 py-0.5 transition hover:bg-white/10 lg:hidden"
      >
        <JalaNusaLogo className="size-6 shrink-0 rounded-md" />
        <span className="text-xs font-extrabold tracking-tight text-white sm:text-sm">
          JalaNusa
        </span>
      </Link>

      {/* Slot Judul & Konteks Halaman */}
      <div className="order-3 flex w-full min-w-0 flex-wrap items-center gap-x-4 gap-y-2 lg:order-none lg:w-auto lg:flex-1">
        {children}
      </div>

      {/* Utilitas Kanan Ringkas */}
      <div className="order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2 lg:order-none">
        <Link
          href="/"
          className="hidden min-h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/95 transition hover:bg-white/18 xl:inline-flex"
        >
          <ArrowLeft size={13} aria-hidden="true" />
          Halaman Awal
        </Link>

        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setUnread(0);
            }}
            aria-expanded={notifOpen}
            aria-haspopup="menu"
            aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : "Notifikasi"}
            className="relative grid size-8 place-items-center rounded-full border border-white/20 bg-white/10 transition hover:bg-white/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:size-9"
          >
            <Bell size={17} aria-hidden="true" />
            {unread > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff6d00] text-[10px] font-extrabold text-[#0e1636]">
                {unread}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="menu"
              aria-label="Info terbaru kapal"
              className="absolute right-0 top-full z-50 mt-2 w-[min(90vw,20rem)] rounded-2xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl shadow-navy-950/20"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <p className="text-xs font-extrabold text-slate-900">Info Terbaru Hari Ini</p>
                <button
                  type="button"
                  onClick={() => setNotifOpen(false)}
                  aria-label="Tutup notifikasi"
                  className="grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
              <ul className="mt-2 space-y-2">
                {SAMPLE_NOTIFS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 rounded-xl bg-slate-50/90 p-2.5"
                    >
                      <span
                        className={`grid size-8 shrink-0 place-items-center rounded-lg ${item.iconClass}`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-slate-600">
                          {item.desc}
                        </p>
                        <span className="mt-1 block text-[10.5px] font-semibold text-slate-400">
                          {item.time}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          disabled={signingOut}
          title="Keluar dari akun"
          aria-label="Keluar dari akun"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white/95 transition hover:bg-rose-600/80 disabled:opacity-60 sm:min-h-9 sm:px-3 sm:text-xs"
        >
          <LogOut size={14} aria-hidden="true" />
          <span className="hidden sm:inline">{signingOut ? "Keluar..." : "Keluar"}</span>
        </button>

        <Link
          href="/profil-kapal"
          aria-label="Profil Kapal KM Bahari 02"
          className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-white/40 bg-[#ff6d00] text-[11px] font-extrabold text-[#0e1636] shadow-xs transition hover:brightness-105 sm:size-9 sm:text-xs"
        >
          KB
        </Link>
      </div>
    </header>
  );
}
