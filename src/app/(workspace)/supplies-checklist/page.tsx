import type { Metadata } from "next";
import SuppliesChecklistClient from "@/client/supplies-checklist-client";

export const metadata: Metadata = {
  title: "Checklist Bekal | JalaNusa",
  description: "Periksa bekal dan alat tangkap sebelum kapal berangkat.",
};

export default function SuppliesChecklistPage() {
  return <SuppliesChecklistClient />;
}
