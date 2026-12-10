import type { Metadata } from "next";
import ActiveVoyageClient from "@/client/component-client/ActiveVoyageClient";

export const metadata: Metadata = {
  title: "Pelayaran Aktif | JalaNusa",
  description: "Pantau perjalanan kapal dan kelengkapan persiapan.",
};

export default function Page() {
  return <ActiveVoyageClient />;
}
