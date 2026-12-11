// Data sintetis untuk mode demo (sesuai spesifikasi: data nelayan/TPI sintetis).
// Nanti diganti dengan data dari backend / agen AI.

export type WaveStatus = "aman" | "waspada" | "bahaya";

export const DEMO_PORT = {
  name: "Dermaga Pelabuhanratu",
  latLng: [-6.988, 106.544] as [number, number],
};

export interface DemoZone {
  id: "A" | "B" | "C";
  code: string;
  name: string;
  distanceKm: number;
  baseWaveM: number;
  stormWaveM: number;
  windKnot: number;
  stormWindKnot: number;
  fish: string[];
  tpiPricePerKg: number;
  baseCatchKg: number;
  latLng: [number, number];
}

export const demoProfiles = [
  {
    id: "nakhoda",
    name: "Pak Budi",
    vessel: "KM Bahari 02",
    role: "Nakhoda",
  },
  {
    id: "petugas",
    name: "Petugas Dermaga",
    vessel: "Pelabuhanratu",
    role: "Posko",
  },
] as const;

export type DemoProfile = (typeof demoProfiles)[number];

export const FUEL_PRICE_PER_LITER = 10_000;
export const ICE_PRICE_PER_KG = 1_400;
export const KM_PER_LITER = 1.6; // radius pergi-pulang efektif (~0.8 km radius per liter)

export const demoZones: DemoZone[] = [
  {
    id: "A",
    code: "Zona A",
    name: "Pesisir Selatan",
    distanceKm: 12,
    baseWaveM: 0.5,
    stormWaveM: 0.9,
    windKnot: 6,
    stormWindKnot: 11,
    fish: ["Kembung", "Teri"],
    tpiPricePerKg: 24_000,
    baseCatchKg: 30,
    latLng: [-7.032, 106.452],
  },
  {
    id: "B",
    code: "Zona B",
    name: "Perairan Teluk Timur",
    distanceKm: 24,
    baseWaveM: 0.7,
    stormWaveM: 1.4,
    windKnot: 8,
    stormWindKnot: 16,
    fish: ["Tongkol", "Cakalang"],
    tpiPricePerKg: 28_750,
    baseCatchKg: 40,
    latLng: [-7.092, 106.365],
  },
  {
    id: "C",
    code: "Zona C",
    name: "Lepas Karang Barat",
    distanceKm: 38,
    baseWaveM: 1.3,
    stormWaveM: 2.3,
    windKnot: 14,
    stormWindKnot: 24,
    fish: ["Tuna Sirip Kuning"],
    tpiPricePerKg: 48_000,
    baseCatchKg: 32,
    latLng: [-7.175, 106.265],
  },
];

export const demoPlanPreview = {
  zone: "Zona B",
  area: "Perairan Teluk Timur",
  targets: ["Tongkol", "Cakalang"],
  waveHeightM: 0.7,
  waveStatus: "aman" as WaveStatus,
  windKnot: 8,
  departure: "04:30",
  returnEta: "12:30",
  grossIncome: 1_150_000,
  fuelCost: 400_000, // 40 L × Rp10.000
  iceCost: 70_000, // 50 kg es
  netProfit: 680_000,
};

export const systemStatus = [
  {
    id: "meteo",
    label: "Open-Meteo Marine API",
    detail: "Cuaca & ombak real-time",
    state: "online",
  },
  {
    id: "telegram",
    label: "Telegram Posko Dermaga",
    detail: "1 grup posko Pelabuhanratu",
    state: "online",
  },
  {
    id: "tpi",
    label: "AI Auto-Sync Harga TPI",
    detail: "Harga otomatis & profit aktual",
    state: "online",
  },
] as const;

export function getWaveStatus(waveM: number): WaveStatus {
  if (waveM < 1.2) return "aman";
  if (waveM <= 1.8) return "waspada";
  return "bahaya";
}

export function evaluateZone(
  zone: DemoZone,
  fuelLiters: number,
  iceKg: number,
  stormMode: boolean,
) {
  const maxRadiusKm = Math.round(fuelLiters * KM_PER_LITER * 0.5);
  const reachable = maxRadiusKm >= zone.distanceKm;
  const waveM = stormMode ? zone.stormWaveM : zone.baseWaveM;
  const windKnot = stormMode ? zone.stormWindKnot : zone.windKnot;
  const waveStatus = getWaveStatus(waveM);

  // Es yang cukup menaikkan mutu/tangkapan tersimpan
  const iceFactor = Math.min(1.15, 0.75 + (iceKg / 50) * 0.25);
  const catchKg = Math.round(zone.baseCatchKg * iceFactor);
  const grossIncome = catchKg * zone.tpiPricePerKg;
  const fuelCost = fuelLiters * FUEL_PRICE_PER_LITER;
  const iceCost = iceKg * ICE_PRICE_PER_KG;
  const netProfit = grossIncome - fuelCost - iceCost;

  return {
    reachable,
    maxRadiusKm,
    waveM,
    windKnot,
    waveStatus,
    catchKg,
    grossIncome,
    fuelCost,
    iceCost,
    netProfit,
    blockedByDanger: waveStatus === "bahaya",
  };
}

export function formatRupiah(value: number) {
  const prefix = value < 0 ? "− Rp " : "Rp ";
  return prefix + Math.abs(value).toLocaleString("id-ID");
}

export function formatWave(m: number) {
  return m.toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " m";
}
