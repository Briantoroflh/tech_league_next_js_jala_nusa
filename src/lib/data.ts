export type ZoneId = "A" | "B" | "C";
export type ZoneStatus = "AMAN" | "WASPADA" | "BAHAYA";

export interface Zone {
  id: ZoneId;
  fish: string;
  wave: number;
  wind: number;
  status: ZoneStatus;
  gross: number;
  cost: number;
  avoided?: boolean;
}

export const ZONES: Zone[] = [
  { id: "B", fish: "Tongkol & Cakalang", wave: 0.7, wind: 8, status: "AMAN", gross: 1_050_000, cost: 370_000 },
  { id: "A", fish: "Kembung", wave: 1.1, wind: 11, status: "AMAN", gross: 890_000, cost: 370_000 },
  { id: "C", fish: "Tenggiri", wave: 1.9, wind: 19, status: "BAHAYA", gross: 0, cost: 0, avoided: true },
];

export const SHIPS = ["KM Bahari 02", "KM Samudra 05", "KM Nusantara 01"];

export const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");
export const profit = (z: Zone) => z.gross - z.cost;
