export interface KkpRawRecord {
  provinsi: string;
  id_prov: string;
  kabupaten_kota: string;
  id_kab: string | null;
  kelompok: string;
  jenis_usaha: string;
  tahun: string;
  produksi_tangkap: string;
  nilai: string;
  harga: string;
}

export interface NormalizedMarketDatasetEntry {
  commonName: string;
  province: string;
  regency: string | null;
  year: number;
  productionTon: number;
  valueMillionIdr: number;
  pricePerKg: number;
  baselineCatchKg: number;
  dataSource: string;
}

export interface MarketPriceRecord {
  fishId: number;
  commonName: string;
  portId: number;
  portName: string;
  pricePerKg: string;
  effectiveDate: string;
  dataSource: string;
  syncedAt: Date;
  baselineCatchKg: string | null;
}

export interface MarketSyncErrorDetail {
  field?: string;
  message: string;
}

export class MarketSyncModuleError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: MarketSyncErrorDetail[],
  ) {
    super(message);
    this.name = "MarketSyncModuleError";
  }
}
