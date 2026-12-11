"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { demoProfiles } from "@/lib/demo-data";
import { setActiveRole, useJalaNusaState } from "@/lib/jalanusa-store";

export function ProfileSwitcher() {
  const state = useJalaNusaState();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const active =
    demoProfiles.find((p) => p.id === state.activeRole) ?? demoProfiles[0];

  const activeLabel =
    active.id === "nakhoda"
      ? `${state.vessel.captainName} • ${state.vessel.vesselName}`
      : `${active.name} • ${state.vessel.homePort.replace("Dermaga ", "")}`;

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

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-navy-200 bg-navy-50 px-3 py-2 text-xs font-bold text-navy-900 transition hover:bg-navy-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500 sm:px-3.5 sm:py-2.5 sm:text-[13px]"
      >
        <span className="max-w-[140px] truncate sm:max-w-none">{activeLabel}</span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-68 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/12"
        >
          {demoProfiles.map((p) => {
            const selected = p.id === active.id;
            const title = p.id === "nakhoda" ? state.vessel.captainName : p.name;
            const sub =
              p.id === "nakhoda"
                ? `${p.role} · ${state.vessel.vesselName}`
                : `${p.role} · ${state.vessel.homePort}`;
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
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                    selected ? "bg-navy-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{title}</span>
                    <span className="block text-xs text-slate-500">{sub}</span>
                  </span>
                  {selected && <Check className="size-4 text-navy-700" aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
