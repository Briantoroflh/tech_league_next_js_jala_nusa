"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ShieldCheck, UserRound } from "lucide-react";
import { demoProfiles } from "@/lib/demo-data";
import { setActiveRole, useJalaNusaState } from "@/lib/jalanusa-store";

export function ProfileSwitcher({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const state = useJalaNusaState();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const active =
    demoProfiles.find((p) => p.id === state.activeRole) ?? demoProfiles[0];

  const isPetugas = active.id === "petugas";
  const shortRoleLabel = isPetugas ? "Admin Posko" : "Nelayan";
  const activeLabel = isPetugas
    ? "Admin Posko"
    : `${state.vessel.captainName.split(" ").slice(0, 2).join(" ")} · ${state.vessel.vesselName}`;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const btnClasses =
    variant === "dark"
      ? "border-white/20 bg-white/12 text-white hover:bg-white/20 focus-visible:outline-white"
      : "border-navy-200 bg-navy-50 text-navy-900 hover:bg-navy-100 focus-visible:outline-navy-500";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex min-h-8 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-9 sm:gap-1.5 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs ${btnClasses}`}
      >
        {isPetugas ? (
          <ShieldCheck className="size-3.5 shrink-0 text-amber-300" aria-hidden />
        ) : (
          <UserRound className="size-3.5 shrink-0" aria-hidden />
        )}
        <span className="sm:hidden">{shortRoleLabel}</span>
        <span className="hidden max-w-[180px] truncate sm:inline">
          {activeLabel}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-[min(86vw,17.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-xl shadow-slate-900/15"
        >
          {demoProfiles.map((p) => {
            const selected = p.id === active.id;
            const title =
              p.id === "nakhoda"
                ? `${state.vessel.captainName} (Nelayan)`
                : "Petugas Dermaga (Admin)";
            const sub =
              p.id === "nakhoda"
                ? `Mode User · ${state.vessel.vesselName}`
                : `Mode Posko · ${state.vessel.homePort}`;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    setActiveRole(p.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                    selected ? "bg-navy-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-slate-900">
                      {title}
                    </span>
                    <span className="block truncate text-xs text-slate-500">
                      {sub}
                    </span>
                  </span>
                  {selected && (
                    <Check className="size-4 shrink-0 text-navy-700" aria-hidden />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
