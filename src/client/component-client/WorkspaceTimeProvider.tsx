"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type DayPhase = "pagi" | "siang" | "sore" | "malam";

interface PhaseMeta {
  label: string;
  greeting: string;
  subtitle: string;
  sampleClock: string;
}

export const PHASE_META: Record<DayPhase, PhaseMeta> = {
  pagi: {
    label: "Pagi",
    greeting: "Selamat Pagi, Pak Budi!",
    subtitle: "Semoga perjalanan pagi ini lancar dan aman di lautan.",
    sampleClock: "07:45 WIB",
  },
  siang: {
    label: "Siang",
    greeting: "Selamat Siang, Pak Budi!",
    subtitle: "Pantau cuaca perairan siang hari dan target tangkapan terbaik.",
    sampleClock: "12:30 WIB",
  },
  sore: {
    label: "Senja",
    greeting: "Selamat Sore, Pak Budi!",
    subtitle: "Cek jadwal pulang sebelum gelap dan pastikan kondisi angin tenang.",
    sampleClock: "17:20 WIB",
  },
  malam: {
    label: "Malam",
    greeting: "Selamat Malam, Pak Budi!",
    subtitle: "Pantau posisi kapal di malam hari & siapkan rencana esok pagi.",
    sampleClock: "20:15 WIB",
  },
};

function getPhaseFromHour(hour: number): DayPhase {
  if (hour >= 5 && hour < 11) return "pagi";
  if (hour >= 11 && hour < 15) return "siang";
  if (hour >= 15 && hour < 18) return "sore";
  return "malam";
}

function formatWibClock(now: Date): string {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  return `${formatted.replace(".", ":")} WIB`;
}

function formatWibDate(now: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(now);
}

interface WorkspaceTimeContextValue {
  phase: DayPhase;
  isAuto: boolean;
  clockLabel: string;
  dateLabel: string;
  meta: PhaseMeta;
  setManualPhase: (next: DayPhase) => void;
  resetToAuto: () => void;
}

const WorkspaceTimeContext = createContext<WorkspaceTimeContextValue | null>(
  null,
);

export function WorkspaceTimeProvider({ children }: { children: ReactNode }) {
  const [autoPhase, setAutoPhase] = useState<DayPhase>("pagi");
  const [manualPhase, setManualPhaseState] = useState<DayPhase | null>(null);
  const [clockLabel, setClockLabel] = useState("07:45 WIB");
  const [dateLabel, setDateLabel] = useState("Jum, 11 Des 2026");

  useEffect(() => {
    const syncNow = () => {
      const now = new Date();
      const jakartaHour = Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          hour12: false,
        }).format(now),
      );
      setAutoPhase(getPhaseFromHour(Number.isNaN(jakartaHour) ? now.getHours() : jakartaHour));
      setClockLabel(formatWibClock(now));
      setDateLabel(formatWibDate(now));
    };

    syncNow();
    const timer = window.setInterval(syncNow, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const phase = manualPhase ?? autoPhase;
  const isAuto = manualPhase === null;
  const meta = PHASE_META[phase];
  const displayClock = isAuto ? clockLabel : meta.sampleClock;

  return (
    <WorkspaceTimeContext.Provider
      value={{
        phase,
        isAuto,
        clockLabel: displayClock,
        dateLabel,
        meta,
        setManualPhase: (next) => setManualPhaseState(next),
        resetToAuto: () => setManualPhaseState(null),
      }}
    >
      {children}
    </WorkspaceTimeContext.Provider>
  );
}

export function useWorkspaceTime(): WorkspaceTimeContextValue {
  const ctx = useContext(WorkspaceTimeContext);
  if (!ctx) {
    throw new Error("useWorkspaceTime must be used within a WorkspaceTimeProvider");
  }
  return ctx;
}

export function useOptionalWorkspaceTime(): WorkspaceTimeContextValue | null {
  return useContext(WorkspaceTimeContext);
}
