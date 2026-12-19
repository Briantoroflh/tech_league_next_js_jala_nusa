"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import {
  useVesselSession,
} from "@/client/vessel-session-provider";
import type { RoleCode } from "@/client/lib/vessel-api";

const ROLE_OPTIONS: {
  code: RoleCode;
  label: string;
  shortTitle: string;
}[] = [
  { code: "NELAYAN", label: "Nakhoda (NELAYAN)", shortTitle: "Nakhoda" },
  {
    code: "PETUGAS_DERMAGA",
    label: "Posko (PETUGAS_DERMAGA)",
    shortTitle: "Petugas Dermaga",
  },
];

export function ProfileSwitcher() {
  const { activeRole, activeVessel, isSwitchingRole, switchRole } =
    useVesselSession();
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const vesselName = activeVessel?.vesselName ?? "KM Bahari 02";
  const captainName = activeVessel?.captainName ?? "Pak Budi";
  const homePortName =
    activeVessel?.homePort.portName ?? "Dermaga Pelabuhanratu";

  const activeLabel =
    activeRole === "NELAYAN"
      ? `${captainName} • ${vesselName}`
      : `Petugas Dermaga • ${homePortName.replace("Dermaga ", "")}`;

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

  async function handleSelectRole(roleCode: RoleCode) {
    if (roleCode === activeRole) {
      setOpen(false);
      return;
    }

    setErrorMessage(null);
    try {
      await switchRole(roleCode);
      setOpen(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal mengganti peran.",
      );
    }
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={isSwitchingRole}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-xl border border-navy-200 bg-navy-50 px-3 py-2 text-xs font-bold text-navy-900 transition hover:bg-navy-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-500 disabled:opacity-65 sm:px-3.5 sm:py-2.5 sm:text-[13px]"
      >
        <span className="max-w-[140px] truncate sm:max-w-none">{activeLabel}</span>
        {isSwitchingRole ? (
          <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden />
        ) : (
          <ChevronDown
            className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        )}
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/12"
        >
          {ROLE_OPTIONS.map((option) => {
            const selected = option.code === activeRole;
            const title =
              option.code === "NELAYAN" ? captainName : "Petugas Dermaga";
            const sub =
              option.code === "NELAYAN"
                ? `${option.label} · ${vesselName}`
                : `${option.label} · ${homePortName}`;
            return (
              <li key={option.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  disabled={isSwitchingRole}
                  onClick={() => void handleSelectRole(option.code)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition disabled:opacity-60 ${
                    selected ? "bg-navy-50" : "hover:bg-slate-50"
                  }`}
                >
                  <span>
                    <span className="block text-sm font-bold text-slate-900">
                      {title}
                    </span>
                    <span className="block text-xs text-slate-500">{sub}</span>
                  </span>
                  {selected && (
                    <Check className="size-4 text-navy-700" aria-hidden />
                  )}
                </button>
              </li>
            );
          })}

          {errorMessage && (
            <li className="mt-1 rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">
              {errorMessage}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
