"use client";

import { Clock3 } from "lucide-react";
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
