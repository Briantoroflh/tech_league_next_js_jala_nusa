import kkpSampleRaw from "../../../../../docs/sample-produksi-ikan-tangkap-kkp.json";
import type {
  KkpRawRecord,
  NormalizedMarketDatasetEntry,
} from "./market-price-model";

export const MARKET_DATA_SOURCE = "dataset-sintetis-pipp-kkp";
export const MARKET_FALLBACK_SOURCE = "fallback-cache";
export const MIN_VALID_YEAR = 2020;
export const MIN_VALID_PRICE_PER_KG = 1000;

function toTitleCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      word
        .split("-")
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
        .join("-"),
    )
    .join(" ");
}

function parseFiniteNumber(raw: string): number | null {
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function deriveBaselineCatchKg(productionTon: number): number {
  // Skala logaritmik ringan dari tonase produksi daerah ke estimasi tangkapan
  // harian kapal kecil (15 - 80 kg per trip).
  if (productionTon <= 0) return 20;
  const scaled = Math.round(15 + Math.log10(productionTon + 1) * 18);
  return Math.min(80, Math.max(15, scaled));
}

export function getSeasonLabel(month: number): string {
  if (month >= 11 || month <= 3) {
    return "Musim Barat / Peralihan";
  }
  if (month >= 4 && month <= 5) {
    return "Musim Peralihan I";
  }
  if (month >= 6 && month <= 9) {
    return "Musim Timur";
  }
  return "Musim Peralihan II";
}

export function mapKkpDatasetRecords(
  rawRecords: readonly KkpRawRecord[] = kkpSampleRaw as KkpRawRecord[],
): NormalizedMarketDatasetEntry[] {
  const dedupedBySpecies = new Map<string, NormalizedMarketDatasetEntry>();

  for (const record of rawRecords) {
    if (record.jenis_usaha?.trim().toUpperCase() !== "LAUT") {
      continue;
    }

    const commonName = toTitleCase(record.kelompok ?? "");
    if (!commonName) {
      continue;
    }

    const year = parseFiniteNumber(record.tahun);
    const pricePerKg = parseFiniteNumber(record.harga);
    const productionTon = parseFiniteNumber(record.produksi_tangkap) ?? 0;
    const valueMillionIdr = parseFiniteNumber(record.nilai) ?? 0;

    if (
      year === null ||
      year < MIN_VALID_YEAR ||
      pricePerKg === null ||
      pricePerKg < MIN_VALID_PRICE_PER_KG
    ) {
      continue;
    }

    const normalized: NormalizedMarketDatasetEntry = {
      commonName,
      province: toTitleCase(record.provinsi ?? ""),
      regency: record.kabupaten_kota?.trim()
        ? toTitleCase(record.kabupaten_kota)
        : null,
      year,
      productionTon,
      valueMillionIdr,
      pricePerKg: Math.round(pricePerKg),
      baselineCatchKg: deriveBaselineCatchKg(productionTon),
      dataSource: MARKET_DATA_SOURCE,
    };

    const existing = dedupedBySpecies.get(commonName.toLowerCase());
    if (!existing || normalized.year >= existing.year) {
      dedupedBySpecies.set(commonName.toLowerCase(), normalized);
    }
  }

  return Array.from(dedupedBySpecies.values());
}
