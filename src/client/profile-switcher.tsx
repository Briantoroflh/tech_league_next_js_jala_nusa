"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Loader2, ShieldCheck, UserRound } from "lucide-react";
import { useVesselSession } from "@/client/vessel-session-provider";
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
    shortTitle: "Admin Posko",
  },
];

export function ProfileSwitcher({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { activeRole, activeVessel, isSwitchingRole, switchRole } =
    useVesselSession();
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const vesselName = activeVessel?.vesselName ?? "KM Bahari 02";
  const captainName = activeVessel?.captainName ?? "Pak Budi";
  const homePortName =
    activeVessel?.homePort.portName ?? "Dermaga Pelabuhanratu";

  const isPetugas = activeRole === "PETUGAS_DERMAGA";
  const shortRoleLabel = isPetugas ? "Admin Posko" : "Nelayan";
  const activeLabel = isPetugas
    ? `Petugas Dermaga • ${homePortName.replace("Dermaga ", "")}`
    : `${captainName} • ${vesselName}`;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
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
      if (
        roleCode === "PETUGAS_DERMAGA" &&
        pathname !== "/dashboard" &&
        !pathname.startsWith("/profil-kapal")
      ) {
        router.push("/dashboard");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal mengganti peran.",
      );
    }
  }

  const btnClasses =
    variant === "dark"
      ? "border-white/20 bg-white/12 text-white hover:bg-white/20 focus-visible:outline-white"
      : "border-navy-200 bg-navy-50 text-navy-900 hover:bg-navy-100 focus-visible:outline-navy-500";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={isSwitchingRole}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex min-h-8 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-65 sm:min-h-9 sm:gap-1.5 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs ${btnClasses}`}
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
        {isSwitchingRole ? (
          <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden />
        ) : (
          <ChevronDown
            className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        )}
      </button>

      {open && (
        <ul
          role="listbox"
          className="absolute right-0 z-50 mt-2 w-[min(86vw,17.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-xl shadow-slate-900/15"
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
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition disabled:opacity-60 ${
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
          {errorMessage && (
            <li className="px-3 py-2 text-xs font-semibold text-rose-600">
              {errorMessage}
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
