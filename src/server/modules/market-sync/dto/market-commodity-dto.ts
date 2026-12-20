export interface MarketCommodityDto {
  fishId: number;
  commonName: string;
  pricePerKg: number;
  baselineCatchKg: number | null;
  effectiveDate: string;
}
