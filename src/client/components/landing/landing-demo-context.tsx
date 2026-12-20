"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  demoZones,
  evaluateZone,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";

export type DemoRole = "nakhoda" | "petugas";

export interface ZoneEvalItem {
  zone: DemoZone;
  result: {
    reachable: boolean;
    maxRadiusKm: number;
    waveM: number;
    windKnot: number;
    waveStatus: WaveStatus;
    catchKg: number;
    grossIncome: number;
    fuelCost: number;
    iceCost: number;
    netProfit: number;
    blockedByDanger: boolean;
  };
}

interface LandingDemoContextValue {
  role: DemoRole;
  setRole: (next: DemoRole) => void;
  fuelLiters: number;
  setFuelLiters: (val: number) => void;
  iceKg: number;
  setIceKg: (val: number) => void;
  stormMode: boolean;
  setStormMode: (val: boolean | ((prev: boolean) => boolean)) => void;
  selectedZoneId: DemoZone["id"];
  setSelectedZoneId: (id: DemoZone["id"]) => void;
  evaluations: ZoneEvalItem[];
  picked: ZoneEvalItem;
  active: ZoneEvalItem;
  wasRerouted: boolean;
  traceStep: number;
  bumpTrace: () => void;
}

const LandingDemoContext = createContext<LandingDemoContextValue | null>(null);

export function LandingDemoProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<DemoRole>("nakhoda");
  const [fuelLiters, setFuelLitersState] = useState(40);
  const [iceKg, setIceKgState] = useState(50);
  const [stormMode, setStormModeState] = useState(false);
  const [selectedZoneId, setSelectedZoneIdState] = useState<DemoZone["id"]>("B");
  const [tracePulseKey, setTracePulseKey] = useState(0);
  const [traceStep, setTraceStep] = useState(4);

  useEffect(() => {
    if (tracePulseKey === 0) return;
    const timers = [
      window.setTimeout(() => setTraceStep(1), 120),
      window.setTimeout(() => setTraceStep(2), 260),
      window.setTimeout(() => setTraceStep(3), 400),
      window.setTimeout(() => setTraceStep(4), 540),
    ];
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [tracePulseKey]);

  const bumpTrace = () => {
    setTraceStep(0);
    setTracePulseKey((k) => k + 1);
  };

  const evaluations = useMemo<ZoneEvalItem[]>(
    () =>
      demoZones.map((zone) => ({
        zone,
        result: evaluateZone(zone, fuelLiters, iceKg, stormMode),
      })),
    [fuelLiters, iceKg, stormMode],
  );

  const picked = useMemo(
    () => evaluations.find((e) => e.zone.id === selectedZoneId) ?? evaluations[1],
    [evaluations, selectedZoneId],
  );

  const active = useMemo(() => {
    const recommended =
      evaluations
        .filter((e) => e.result.reachable && !e.result.blockedByDanger)
        .sort((a, b) => b.result.netProfit - a.result.netProfit)[0] ??
      evaluations[0];

    return picked.result.blockedByDanger || !picked.result.reachable
      ? recommended
      : picked;
  }, [evaluations, picked]);

  const wasRerouted = picked.zone.id !== active.zone.id;

  const value: LandingDemoContextValue = {
    role,
    setRole,
    fuelLiters,
    setFuelLiters: (val) => {
      setFuelLitersState(Math.min(80, Math.max(20, val)));
      bumpTrace();
    },
    iceKg,
    setIceKg: (val) => {
      setIceKgState(Math.min(100, Math.max(25, val)));
      bumpTrace();
    },
    stormMode,
    setStormMode: (val) => {
      setStormModeState(val);
      bumpTrace();
    },
    selectedZoneId,
    setSelectedZoneId: (id) => {
      setSelectedZoneIdState(id);
      bumpTrace();
    },
    evaluations,
    picked,
    active,
    wasRerouted,
    traceStep,
    bumpTrace,
  };

  return (
    <LandingDemoContext.Provider value={value}>
      {children}
    </LandingDemoContext.Provider>
  );
}

export function useLandingDemo(): LandingDemoContextValue {
  const ctx = useContext(LandingDemoContext);
  if (!ctx) {
    throw new Error("useLandingDemo must be used within LandingDemoProvider");
  }
  return ctx;
}
