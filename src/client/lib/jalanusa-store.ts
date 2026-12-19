"use client";

import { useSyncExternalStore } from "react";
import {
  DEMO_PORT,
  FUEL_PRICE_PER_LITER,
  ICE_PRICE_PER_KG,
  demoProfiles,
  formatRupiah,
  formatWave,
  getWaveStatus,
  type DemoProfile,
  type DemoZone,
  type WaveStatus,
} from "./demo-data";

export interface VesselProfile {
  vesselName: string;
  captainName: string;
  homePort: string;
  engineHp: number;
  fuelConsumptionLPerKm: number;
  boxCapacityKg: number;
}

export interface TripChecklistItem {
  id: string;
  label: string;
  category: "BEKAL" | "ALAT_TANGKAP" | "KESELAMATAN";
  checked: boolean;
}

export interface LastKnownGps {
  lat: number;
  lng: number;
  recordedAt: string;
  source: "browser" | "pesisir";
}

export interface ActiveTrip {
  id: string;
  vesselName: string;
  captainName: string;
  zoneId: DemoZone["id"];
  zoneCode: string;
  zoneName: string;
  targets: string[];
  waveM: number;
  waveStatus: WaveStatus;
  windKnot: number;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  returnEta: string;
  durationHours: number;
  grossIncome: number;
  fuelCost: number;
  iceCost: number;
  estimatedNetProfit: number;
  status: "BERLAYAR" | "OVERDUE_ALARM";
  approvedAt: string;
  lastKnownGps: LastKnownGps;
  checklist: TripChecklistItem[];
  overdueWeather?: {
    waveM: number;
    windKnot: number;
    checkedAt: string;
  };
}

export interface CompletedTrip {
  id: string;
  vesselName: string;
  zoneId: DemoZone["id"];
  zoneCode: string;
  zoneName: string;
  targets: string[];
  departureTime: string;
  checkedInAt: string;
  estimatedNetProfit: number;
  actualProfit: number;
  verifiedBy: "Nakhoda" | "Petugas Dermaga";
  calibrationFactorAfter: number;
}

export interface TelegramLogEntry {
  id: string;
  type: "BERANGKAT" | "PULANG" | "DARURAT";
  timestamp: string;
  title: string;
  lines: string[];
}

export interface JalaNusaState {
  activeRole: DemoProfile["id"];
  vessel: VesselProfile;
  zoneCalibration: Record<DemoZone["id"], number>;
  activeTrip: ActiveTrip | null;
  history: CompletedTrip[];
  telegramLogs: TelegramLogEntry[];
}

const STORAGE_KEY = "jalanusa_demo_state_v2";

export function buildChecklistForTargets(
  targets: string[],
  iceKg: number,
  fuelLiters: number,
): TripChecklistItem[] {
  const joined = targets.join(" ").toLowerCase();
  const gearLabel = joined.includes("tuna")
    ? "Pancing Rawai Tuna & Tali Utama"
    : joined.includes("kembung")
      ? "Jaring Payang Halus & Lampu Pikat"
      : "Jaring Gillnet & Pancing Tonda";

  return [
    {
      id: "gear-main",
      label: gearLabel,
      category: "ALAT_TANGKAP",
      checked: true,
    },
    {
      id: "gear-ice",
      label: `Es batu ${iceKg} kg & boks fiber tersegel`,
      category: "BEKAL",
      checked: true,
    },
    {
      id: "bekal-solar",
      label: `Solar ${fuelLiters} L + jeriken cadangan 10%`,
      category: "BEKAL",
      checked: true,
    },
    {
      id: "bekal-logistik",
      label: "Air tawar, bekal makan & termos kopi",
      category: "BEKAL",
      checked: false,
    },
    {
      id: "safe-jacket",
      label: "Jaket pelampung (life jacket) sesuai jumlah ABK",
      category: "KESELAMATAN",
      checked: true,
    },
    {
      id: "safe-phone",
      label: "HP baterai 100% + powerbank & plastik kedap air",
      category: "KESELAMATAN",
      checked: false,
    },
    {
      id: "safe-p3k",
      label: "Kotak P3K, senter sorot & peluit darurat",
      category: "KESELAMATAN",
      checked: false,
    },
  ];
}

const INITIAL_ACTIVE_TRIP: ActiveTrip = {
  id: "trip-demo-02",
  vesselName: "KM Bahari 02",
  captainName: "Pak Budi",
  zoneId: "B",
  zoneCode: "Zona B",
  zoneName: "Perairan Teluk Timur",
  targets: ["Tongkol", "Cakalang"],
  waveM: 0.7,
  waveStatus: "aman",
  windKnot: 8,
  fuelLiters: 40,
  iceKg: 50,
  departureTime: "04:30 WIB",
  returnEta: "12:30 WIB",
  durationHours: 8,
  grossIncome: 1_150_000,
  fuelCost: 400_000,
  iceCost: 70_000,
  estimatedNetProfit: 680_000,
  status: "BERLAYAR",
  approvedAt: "04:15 WIB",
  lastKnownGps: {
    lat: -7.0512,
    lng: 106.468,
    recordedAt: "06:15 WIB",
    source: "pesisir",
  },
  checklist: buildChecklistForTargets(["Tongkol", "Cakalang"], 50, 40),
};

export const INITIAL_STATE: JalaNusaState = {
  activeRole: "nakhoda",
  vessel: {
    vesselName: "KM Bahari 02",
    captainName: "Pak Budi",
    homePort: DEMO_PORT.name,
    engineHp: 40,
    fuelConsumptionLPerKm: 0.625,
    boxCapacityKg: 120,
  },
  zoneCalibration: {
    A: 1.0,
    B: 1.0,
    C: 1.0,
  },
  activeTrip: INITIAL_ACTIVE_TRIP,
  history: [
    {
      id: "trip-hist-1",
      vesselName: "KM Bahari 02",
      zoneId: "B",
      zoneCode: "Zona B",
      zoneName: "Perairan Teluk Timur",
      targets: ["Tongkol", "Cakalang"],
      departureTime: "04:30 WIB",
      checkedInAt: "12:20 WIB · Kemarin",
      estimatedNetProfit: 650_000,
      actualProfit: 695_000,
      verifiedBy: "Nakhoda",
      calibrationFactorAfter: 1.03,
    },
    {
      id: "trip-hist-2",
      vesselName: "KM Bahari 02",
      zoneId: "A",
      zoneCode: "Zona A",
      zoneName: "Pesisir Selatan",
      targets: ["Kembung", "Teri"],
      departureTime: "05:00 WIB",
      checkedInAt: "11:45 WIB · 3 hari lalu",
      estimatedNetProfit: 390_000,
      actualProfit: 410_000,
      verifiedBy: "Petugas Dermaga",
      calibrationFactorAfter: 1.02,
    },
  ],
  telegramLogs: [
    {
      id: "tg-init-1",
      type: "BERANGKAT",
      timestamp: "04:15 WIB",
      title: "[LAPORAN KEBERANGKATAN - JALANUSA]",
      lines: [
        "KM Bahari 02 (Pak Budi) menuju Zona B (Perairan Teluk Timur) — Target: Tongkol & Cakalang.",
        "Cuaca: Cerah, Ombak 0,7 m (AMAN).",
        "Berangkat 04:30 WIB | Estimasi Pulang 12:30 WIB.",
      ],
    },
  ],
};

function nowWib(): string {
  return (
    new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }) + " WIB"
  );
}

/** Hitung estimasi zona memakai profil kapal mandiri + kalibrasi profit aktual. */
export function evaluateZoneWithVessel(
  zone: DemoZone,
  fuelLiters: number,
  iceKg: number,
  stormMode: boolean,
  vessel: VesselProfile,
  calibrationFactor: number,
) {
  // Radius tempuh pergi-pulang = (BBM / konsumsi_per_km) / 2
  const effectiveConsumption = Math.max(0.25, vessel.fuelConsumptionLPerKm);
  const maxRadiusKm = Math.round(fuelLiters / effectiveConsumption / 2);
  const reachable = maxRadiusKm >= zone.distanceKm;

  const waveM = stormMode ? zone.stormWaveM : zone.baseWaveM;
  const windKnot = stormMode ? zone.stormWindKnot : zone.windKnot;
  const waveStatus = getWaveStatus(waveM);

  const iceFactor = Math.min(1.15, 0.75 + (iceKg / 50) * 0.25);
  const cappedCatchKg = Math.min(
    vessel.boxCapacityKg,
    Math.round(zone.baseCatchKg * iceFactor * calibrationFactor),
  );
  const grossIncome = cappedCatchKg * zone.tpiPricePerKg;
  const fuelCost = fuelLiters * FUEL_PRICE_PER_LITER;
  const iceCost = iceKg * ICE_PRICE_PER_KG;
  const netProfit = grossIncome - fuelCost - iceCost;

  return {
    reachable,
    maxRadiusKm,
    waveM,
    windKnot,
    waveStatus,
    catchKg: cappedCatchKg,
    grossIncome,
    fuelCost,
    iceCost,
    netProfit,
    blockedByDanger: waveStatus === "bahaya",
    calibrationPct: Math.round((calibrationFactor - 1) * 100),
  };
}

export function buildWhatsappSummary(trip: {
  vesselName: string;
  captainName: string;
  zoneCode: string;
  zoneName: string;
  targets: string[];
  waveM: number;
  departureTime: string;
  returnEta: string;
}): string {
  return `Assalamualaikum, ${trip.vesselName} (${trip.captainName}) berangkat melaut pukul ${trip.departureTime} ke ${trip.zoneCode} (${trip.zoneName}), target ${trip.targets.join(" & ")}. Cuaca aman (ombak ${formatWave(trip.waveM)}). Estimasi bersandar kembali ${trip.returnEta}. Info sudah tercatat di Posko Dermaga JalaNusa.`;
}

// ============================================================================
// In-memory store + localStorage persistence untuk sinkronisasi antar-halaman
// ============================================================================
let memoryState: JalaNusaState = INITIAL_STATE;
let hydratedFromStorage = false;
const listeners = new Set<() => void>();

function ensureHydrated() {
  if (hydratedFromStorage || typeof window === "undefined") return;
  hydratedFromStorage = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<JalaNusaState>;
      memoryState = {
        ...INITIAL_STATE,
        ...parsed,
        vessel: { ...INITIAL_STATE.vessel, ...(parsed.vessel ?? {}) },
        zoneCalibration: {
          ...INITIAL_STATE.zoneCalibration,
          ...(parsed.zoneCalibration ?? {}),
        },
      };
    }
  } catch {
    memoryState = INITIAL_STATE;
  }
}

function emitChange(next: JalaNusaState) {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan kuota penuh
    }
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  ensureHydrated();
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      hydratedFromStorage = false;
      ensureHydrated();
      cb();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSnapshot(): JalaNusaState {
  ensureHydrated();
  return memoryState;
}

function getServerSnapshot(): JalaNusaState {
  return INITIAL_STATE;
}

export function useJalaNusaState() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function getActiveProfile(roleId: DemoProfile["id"]): DemoProfile {
  return demoProfiles.find((p) => p.id === roleId) ?? demoProfiles[0];
}

// ============================================================================
// Actions (memicu perubahan state + log Telegram Posko)
// ============================================================================
export function setActiveRole(roleId: DemoProfile["id"]) {
  ensureHydrated();
  emitChange({ ...memoryState, activeRole: roleId });
}

export function updateVesselProfile(patch: Partial<VesselProfile>) {
  ensureHydrated();
  emitChange({
    ...memoryState,
    vessel: { ...memoryState.vessel, ...patch },
  });
}

export function approveAndStartTrip(plan: {
  zone: DemoZone;
  fuelLiters: number;
  iceKg: number;
  departureTime: string;
  returnEta: string;
  durationHours: number;
  waveM: number;
  windKnot: number;
  grossIncome: number;
  fuelCost: number;
  iceCost: number;
  netProfit: number;
}) {
  ensureHydrated();
  const timeStr = nowWib();
  const waveStatus = getWaveStatus(plan.waveM);
  const newTrip: ActiveTrip = {
    id: `trip-${Date.now()}`,
    vesselName: memoryState.vessel.vesselName,
    captainName: memoryState.vessel.captainName,
    zoneId: plan.zone.id,
    zoneCode: plan.zone.code,
    zoneName: plan.zone.name,
    targets: plan.zone.fish,
    waveM: plan.waveM,
    waveStatus,
    windKnot: plan.windKnot,
    fuelLiters: plan.fuelLiters,
    iceKg: plan.iceKg,
    departureTime: plan.departureTime,
    returnEta: plan.returnEta,
    durationHours: plan.durationHours,
    grossIncome: plan.grossIncome,
    fuelCost: plan.fuelCost,
    iceCost: plan.iceCost,
    estimatedNetProfit: plan.netProfit,
    status: "BERLAYAR",
    approvedAt: timeStr,
    lastKnownGps: {
      lat: DEMO_PORT.latLng[0],
      lng: DEMO_PORT.latLng[1],
      recordedAt: timeStr,
      source: "pesisir",
    },
    checklist: buildChecklistForTargets(plan.zone.fish, plan.iceKg, plan.fuelLiters),
  };

  const logEntry: TelegramLogEntry = {
    id: `tg-${Date.now()}`,
    type: "BERANGKAT",
    timestamp: timeStr,
    title: "[LAPORAN KEBERANGKATAN - JALANUSA]",
    lines: [
      `${newTrip.vesselName} (${newTrip.captainName}) menuju ${newTrip.zoneCode} (${newTrip.zoneName}) — Target: ${newTrip.targets.join(" & ")}.`,
      `Cuaca: Ombak ${formatWave(newTrip.waveM)} (${waveStatus.toUpperCase()}), Angin ${newTrip.windKnot} knot.`,
      `Berangkat ${newTrip.departureTime} | Estimasi Pulang ${newTrip.returnEta}.`,
    ],
  };

  emitChange({
    ...memoryState,
    activeTrip: newTrip,
    telegramLogs: [logEntry, ...memoryState.telegramLogs].slice(0, 12),
  });
}

export function toggleChecklistItem(itemId: string) {
  ensureHydrated();
  if (!memoryState.activeTrip) return;
  emitChange({
    ...memoryState,
    activeTrip: {
      ...memoryState.activeTrip,
      checklist: memoryState.activeTrip.checklist.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item,
      ),
    },
  });
}

export function recordLastKnownGps(gps: LastKnownGps) {
  ensureHydrated();
  if (!memoryState.activeTrip) return;
  emitChange({
    ...memoryState,
    activeTrip: {
      ...memoryState.activeTrip,
      lastKnownGps: gps,
    },
  });
}

export function triggerOverdueWatchdog() {
  ensureHydrated();
  if (!memoryState.activeTrip) return;
  const trip = memoryState.activeTrip;
  const timeStr = nowWib();
  const updatedWave = 1.9;
  const updatedWind = 18;
  const latStr = trip.lastKnownGps.lat.toFixed(4);
  const lngStr = trip.lastKnownGps.lng.toFixed(4);

  const alertLog: TelegramLogEntry = {
    id: `tg-alarm-${Date.now()}`,
    type: "DARURAT",
    timestamp: timeStr,
    title: "[PERINGATAN TERLAMBAT PULANG — JALANUSA]",
    lines: [
      `Status Kapal: ${trip.vesselName} (${trip.captainName}) — Belum Check-In Pulang (Lewat 90 menit dari estimasi ${trip.returnEta}).`,
      `Tujuan Awal: ${trip.zoneCode} — ${trip.zoneName} (Target: ${trip.targets.join(" & ")}).`,
      `GPS Terakhir (Saat Sinyal Masuk): ${latStr}, ${lngStr} (${trip.lastKnownGps.recordedAt}) → https://maps.google.com/?q=${latStr},${lngStr}`,
      `Cek Cuaca Terbaru (AI): WASPADA — Tinggi ombak sekitar ${trip.zoneCode} meningkat menjadi ${formatWave(updatedWave)} (Angin ${updatedWind} knot).`,
      `Tindakan Petugas (HITL): Verifikasi apakah kapal sudah bersandar (lupa Check-In) atau segera hubungi kapal terdekat di arah ${trip.zoneCode}.`,
    ],
  };

  emitChange({
    ...memoryState,
    activeTrip: {
      ...trip,
      status: "OVERDUE_ALARM",
      overdueWeather: {
        waveM: updatedWave,
        windKnot: updatedWind,
        checkedAt: timeStr,
      },
    },
    telegramLogs: [alertLog, ...memoryState.telegramLogs].slice(0, 12),
  });
}

export function completeTripAndLearn(
  actualProfit: number,
  verifiedBy: "Nakhoda" | "Petugas Dermaga",
) {
  ensureHydrated();
  const trip = memoryState.activeTrip;
  if (!trip) return;

  const timeStr = nowWib();
  const baseEst = Math.max(100_000, trip.estimatedNetProfit);
  const ratio = Math.min(1.35, Math.max(0.7, actualProfit / baseEst));
  const prevCal = memoryState.zoneCalibration[trip.zoneId] ?? 1.0;
  const nextCal = Number((prevCal * 0.65 + prevCal * ratio * 0.35).toFixed(2));

  const doneEntry: CompletedTrip = {
    id: trip.id,
    vesselName: trip.vesselName,
    zoneId: trip.zoneId,
    zoneCode: trip.zoneCode,
    zoneName: trip.zoneName,
    targets: trip.targets,
    departureTime: trip.departureTime,
    checkedInAt: `${timeStr} · Hari Ini`,
    estimatedNetProfit: trip.estimatedNetProfit,
    actualProfit,
    verifiedBy,
    calibrationFactorAfter: nextCal,
  };

  const returnLog: TelegramLogEntry = {
    id: `tg-pulang-${Date.now()}`,
    type: "PULANG",
    timestamp: timeStr,
    title: "[KAPAL KEMBALI SELAMAT - JALANUSA]",
    lines: [
      `${trip.vesselName} (${trip.captainName}) telah bersandar dan Check-In pada ${timeStr} di ${memoryState.vessel.homePort} (Diverifikasi: ${verifiedBy}).`,
      `Status Watchdog ditutup. Profit aktual ${formatRupiah(actualProfit)} memperbarui kalibrasi ${trip.zoneCode}.`,
    ],
  };

  emitChange({
    ...memoryState,
    zoneCalibration: {
      ...memoryState.zoneCalibration,
      [trip.zoneId]: nextCal,
    },
    activeTrip: null,
    history: [doneEntry, ...memoryState.history].slice(0, 10),
    telegramLogs: [returnLog, ...memoryState.telegramLogs].slice(0, 12),
  });
}

export function resetDemoTrip() {
  ensureHydrated();
  emitChange(INITIAL_STATE);
}
