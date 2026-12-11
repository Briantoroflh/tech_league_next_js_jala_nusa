"use client";

import { CheckCircle2, Clock3 } from "lucide-react";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import { CelestialPhaseIcon } from "@/client/component-ui/CelestialPhaseIcon";
import {
  useWorkspaceTime,
  type DayPhase,
} from "@/client/component-client/WorkspaceTimeProvider";

const PHASE_CYCLE: DayPhase[] = ["pagi", "siang", "sore", "malam"];

export default function DashboardHeaderClient() {
  const { phase, clockLabel, dateLabel, meta, setManualPhase } = useWorkspaceTime();

  const cyclePhase = () => {
    const nextIdx = (PHASE_CYCLE.indexOf(phase) + 1) % PHASE_CYCLE.length;
    setManualPhase(PHASE_CYCLE[nextIdx]);
  };

  return (
    <Header>
      <HeaderTitle
        icon={<CelestialPhaseIcon phase={phase} className="size-8" />}
        title={meta.greeting}
        subtitle={meta.subtitle}
      />

      <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end sm:gap-3">
        {/* Tombol siklus fase ringkas di layar HP (< md) */}
        <button
          type="button"
          onClick={cyclePhase}
          className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-navy-950/55 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-xs md:hidden"
        >
          <span>{meta.label}</span>
        </button>

        <span className="flex items-center gap-1.5 rounded-full border border-emerald-100/25 bg-emerald-950/60 px-3 py-1.5 text-[10px] font-bold backdrop-blur-xs sm:px-4 sm:text-xs">
          <CheckCircle2 size={14} className="text-emerald-300" />
          Sistem Normal
        </span>

        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-navy-950/40 px-2.5 py-1 backdrop-blur-xs">
          <Clock3 size={16} className="text-sky-200" />
          <span>
            <span className="block text-[11px] font-bold leading-tight sm:text-xs">
              {clockLabel}
            </span>
            <span className="block text-[9px] leading-tight text-sky-100/80 sm:text-[10px]">
              {dateLabel}
            </span>
          </span>
        </div>
      </div>
    </Header>
  );
}
