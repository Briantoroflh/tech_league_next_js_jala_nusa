import type { Metadata } from "next";
import VoyageHistoryClient from "@/client/component-client/VoyageHistoryClient";

export const metadata: Metadata = {
  title: "Riwayat Pelayaran | JalaNusa",
  description: "Lihat perjalanan kapal, rute, dan hasil tangkapan sebelumnya.",
};

export default function Page() {
  return <VoyageHistoryClient />;
}
