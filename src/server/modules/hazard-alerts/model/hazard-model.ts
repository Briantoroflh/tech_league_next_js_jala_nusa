export type HazardType =
  | "TSUNAMI_EARTHQUAKE"
  | "EARTHQUAKE"
  | "EXTREME_WAVE";

export type HazardSeverity = "WASPADA" | "SIAGA" | "AWAS";

export type HazardSource = "BMKG" | "MARINE_WEATHER" | "SIMULATION";

export type HazardStatus = "ACTIVE" | "RESOLVED";

export type PositionSource = "LAST_GPS" | "TARGET_ZONE";

export type EvacuationGuidanceCode =
  | "MOVE_TO_DEEP_SEA"
  | "EVACUATE_HIGH_GROUND"
  | "SEEK_SAFE_WATERS";

export type ExposureResponseStatus = "PENDING" | "SAFE" | "SOS";

export const EXTREME_WAVE_THRESHOLD_M = 2.5;
export const NEAR_COAST_THRESHOLD_KM = 3;
export const DEFAULT_EXTREME_WAVE_RADIUS_KM = 50;
export const BMKG_AUTOGEMPA_URL =
  "https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json";

export interface EvacuationGuidance {
  code: EvacuationGuidanceCode;
  title: string;
  summary: string;
  steps: string[];
  disclaimer: string;
}

export interface ParsedBmkgEarthquake {
  externalRef: string;
  title: string;
  description: string;
  magnitude: number;
  depthKm: number | null;
  epicenterLat: number;
  epicenterLng: number;
  hasTsunamiPotential: boolean;
  occurredAt: Date;
}

export function buildGoogleMapsLink(
  latitude: number,
  longitude: number,
): string {
  return `https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}

export function calculateHaversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function calculateHazardRadiusKm(
  magnitude: number,
  hasTsunamiPotential: boolean,
): number {
  if (!Number.isFinite(magnitude) || magnitude <= 0) {
    return hasTsunamiPotential ? 200 : 0;
  }

  if (magnitude >= 7.0) {
    return hasTsunamiPotential ? 500 : 400;
  }
  if (magnitude >= 6.0) {
    return hasTsunamiPotential ? 350 : 200;
  }
  if (magnitude >= 5.0) {
    return hasTsunamiPotential ? 250 : 100;
  }
  return hasTsunamiPotential ? 200 : 0;
}

export function classifyEarthquakeSeverity(
  magnitude: number,
  hasTsunamiPotential: boolean,
): HazardSeverity {
  if (hasTsunamiPotential || magnitude >= 7.0) return "AWAS";
  if (magnitude >= 6.0) return "SIAGA";
  return "WASPADA";
}

export function classifyExtremeWaveSeverity(
  waveHeightM: number,
): HazardSeverity {
  if (waveHeightM >= 3.5) return "AWAS";
  if (waveHeightM >= 3.0) return "SIAGA";
  return "WASPADA";
}

const OFFICIAL_DISCLAIMER =
  "Peringatan ini bersifat pelengkap. Selalu ikuti arahan resmi BMKG, BNPB, dan Basarnas.";

export function getEvacuationGuidanceByCode(
  code: EvacuationGuidanceCode,
): EvacuationGuidance {
  switch (code) {
    case "EVACUATE_HIGH_GROUND":
      return {
        code,
        title: "Dekat Pantai / Muara — Menuju Dataran Tinggi",
        summary:
          "Posisi kapal sangat dekat dengan pantai atau muara dangkal. Jangan bertahan di area pelabuhan saat peringatan tsunami aktif.",
        steps: [
          "Segera merapat aman bila masih memungkinkan, lalu tinggalkan kapal dan bergerak cepat ke dataran tinggi.",
          "Hindari muara sungai, dermaga dangkal, dan garis pantai hingga peringatan resmi dicabut.",
          "Kenakan jaket pelampung dan bawa alat komunikasi/HP yang terisi daya.",
          "Tekan tombol 'Saya Aman' setelah tiba di lokasi aman atau 'SOS' jika membutuhkan pertolongan.",
        ],
        disclaimer: OFFICIAL_DISCLAIMER,
      };
    case "MOVE_TO_DEEP_SEA":
      return {
        code,
        title: "Di Laut Lepas — Tetap di Laut Dalam, Jangan Masuk Muara",
        summary:
          "Kapal berada di perairan lepas. Gelombang tsunami jauh lebih berbahaya di perairan dangkal dan pelabuhan dibanding di laut dalam.",
        steps: [
          "Jangan kembali masuk ke muara atau pelabuhan selama peringatan tsunami aktif.",
          "Arahkan kapal menjauh dari pantai menuju perairan lebih dalam (>50–100 m) dengan haluan menghadap gelombang.",
          "Kenakan jaket pelampung seluruh awak dan amankan muatan berat di dek.",
          "Biarkan GPS Darurat aktif agar posisi terakhir tercatat, lalu tekan 'Saya Aman' atau 'SOS'.",
        ],
        disclaimer: OFFICIAL_DISCLAIMER,
      };
    case "SEEK_SAFE_WATERS":
    default:
      return {
        code: "SEEK_SAFE_WATERS",
        title: "Gelombang Ekstrem — Menuju Perairan Terlindung",
        summary:
          "Tinggi gelombang melampaui ambang batas aman pelayaran kapal kecil. Segera hentikan aktivitas penangkapan ikan.",
        steps: [
          "Hentikan penangkapan ikan, gulung jaring/alat tangkap, dan kenakan jaket pelampung.",
          "Kurangi kecepatan mesin dan arahkan haluan kapal memotong ombak secara miring (jangan melintang).",
          "Menuju perairan terlindung atau pelabuhan terdekat yang aman untuk bersandar.",
          "Laporkan kondisi awak lewat tombol 'Saya Aman' atau 'SOS' agar Posko memantau GPS terakhir.",
        ],
        disclaimer: OFFICIAL_DISCLAIMER,
      };
  }
}

export function determineEvacuationGuidance(input: {
  hazardType: HazardType;
  distanceFromPortKm: number;
}): EvacuationGuidance {
  if (input.hazardType === "EXTREME_WAVE") {
    return getEvacuationGuidanceByCode("SEEK_SAFE_WATERS");
  }
  if (input.distanceFromPortKm <= NEAR_COAST_THRESHOLD_KM) {
    return getEvacuationGuidanceByCode("EVACUATE_HIGH_GROUND");
  }
  return getEvacuationGuidanceByCode("MOVE_TO_DEEP_SEA");
}

export function parseBmkgAutoGempa(
  payload: unknown,
): ParsedBmkgEarthquake | null {
  if (!payload || typeof payload !== "object") return null;
  const infogempa = (payload as { Infogempa?: { gempa?: unknown } }).Infogempa;
  const gempa = infogempa?.gempa;
  if (!gempa || typeof gempa !== "object") return null;

  const record = gempa as Record<string, unknown>;
  const coordsRaw =
    typeof record.Coordinates === "string" ? record.Coordinates.trim() : "";
  const [latStr, lngStr] = coordsRaw.split(",").map((s) => s.trim());
  const epicenterLat = Number(latStr);
  const epicenterLng = Number(lngStr);
  const magnitude = Number(record.Magnitude);

  if (
    !Number.isFinite(epicenterLat) ||
    !Number.isFinite(epicenterLng) ||
    !Number.isFinite(magnitude)
  ) {
    return null;
  }

  const depthRaw = typeof record.Kedalaman === "string" ? record.Kedalaman : "";
  const depthMatch = depthRaw.match(/(\d+(?:\.\d+)?)/);
  const depthKm = depthMatch ? Number(depthMatch[1]) : null;

  const wilayah =
    typeof record.Wilayah === "string" && record.Wilayah.trim()
      ? record.Wilayah.trim()
      : "Perairan Indonesia";
  const potensi =
    typeof record.Potensi === "string" ? record.Potensi.trim() : "";
  const potensiLower = potensi.toLowerCase();
  const hasTsunamiPotential =
    potensiLower.includes("tsunami") &&
    !potensiLower.includes("tidak berpotensi tsunami");

  const dateTimeRaw =
    typeof record.DateTime === "string" && record.DateTime.trim()
      ? record.DateTime.trim()
      : null;
  const occurredAt = dateTimeRaw ? new Date(dateTimeRaw) : new Date();
  const validOccurredAt = Number.isNaN(occurredAt.getTime())
    ? new Date()
    : occurredAt;

  const externalRef = `bmkg:${dateTimeRaw ?? validOccurredAt.toISOString()}:${magnitude.toFixed(1)}`;
  const title = hasTsunamiPotential
    ? `Peringatan Tsunami — Gempa M${magnitude.toFixed(1)} ${wilayah}`
    : `Gempa Laut M${magnitude.toFixed(1)} — ${wilayah}`;
  const description = [
    `Magnitudo ${magnitude.toFixed(1)}${depthKm !== null ? `, kedalaman ${depthKm} km` : ""}.`,
    wilayah + ".",
    potensi || "Pantau terus informasi resmi BMKG.",
  ].join(" ");

  return {
    externalRef,
    title,
    description,
    magnitude,
    depthKm,
    epicenterLat,
    epicenterLng,
    hasTsunamiPotential,
    occurredAt: validOccurredAt,
  };
}
