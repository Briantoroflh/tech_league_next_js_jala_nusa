"use client";

import { Clock3 } from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { CelestialPhaseIcon } from "@/client/components/celestial-phase-icon";
import { useVesselSession } from "@/client/vessel-session-provider";
import { useWorkspaceTime, type DayPhase } from "@/client/workspace-time-provider";

const GREETING_PREFIX: Record<DayPhase, string> = {
  pagi: "Selamat Pagi",
  siang: "Selamat Siang",
  sore: "Selamat Sore",
  malam: "Selamat Malam",
};

export default function DashboardHeaderClient() {
  const { phase, clockLabel, dateLabel, meta } = useWorkspaceTime();
  const { currentUserFullName } = useVesselSession();
  const displayName = currentUserFullName?.trim();
  const greeting = displayName
    ? `${GREETING_PREFIX[phase]}, ${displayName}!`
    : `${GREETING_PREFIX[phase]}!`;

  return (
    <Header>
      <HeaderTitle
        icon={<CelestialPhaseIcon phase={phase} className="size-8" />}
        title={greeting}
        subtitle={meta.subtitle}
      />

      <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end">
        <div className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-navy-950/55 px-3 backdrop-blur-xs">
          <Clock3 size={13} className="shrink-0 text-sky-200" />
          <span className="text-xs font-bold leading-none">{clockLabel}</span>
          <span className="text-white/35" aria-hidden="true">
            ·
          </span>
          <span className="text-[11px] font-medium leading-none text-sky-100/85">
            {dateLabel}
          </span>
        </div>
      </div>
    </Header>
  );
}
