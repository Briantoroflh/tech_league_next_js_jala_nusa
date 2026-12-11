"use client";

import { CheckCircle2, Clock3 } from "lucide-react";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import { CelestialPhaseIcon } from "@/client/component-ui/CelestialPhaseIcon";
import { useWorkspaceTime } from "@/client/component-client/WorkspaceTimeProvider";

export default function DashboardHeaderClient() {
  const { phase, clockLabel, dateLabel, meta } = useWorkspaceTime();

  return (
    <Header>
      <HeaderTitle
        icon={<CelestialPhaseIcon phase={phase} className="size-8" />}
        title={meta.greeting}
        subtitle={meta.subtitle}
      />

      <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end sm:gap-2.5">
        <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-emerald-100/25 bg-emerald-950/60 px-3 text-[11px] font-bold backdrop-blur-xs sm:text-xs">
          <CheckCircle2 size={14} className="shrink-0 text-emerald-300" />
          Sistem Normal
        </span>

        <div className="inline-flex h-8 items-center gap-2 rounded-full border border-white/15 bg-navy-950/45 px-3 backdrop-blur-xs">
          <Clock3 size={14} className="shrink-0 text-sky-200" />
          <span className="text-[11px] font-bold leading-none sm:text-xs">
            {clockLabel}
          </span>
          <span className="text-white/35" aria-hidden="true">
            ·
          </span>
          <span className="text-[10.5px] font-medium leading-none text-sky-100/85 sm:text-[11px]">
            {dateLabel}
          </span>
        </div>
      </div>
    </Header>
  );
}
