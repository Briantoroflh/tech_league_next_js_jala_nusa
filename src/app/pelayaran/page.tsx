import type { Metadata } from "next";
import { VoyageWorkspace } from "@/components/workspace/voyage-workspace";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";

export const metadata: Metadata = {
  title: "Pelayaran Aktif, Ceklis & Riwayat — JalaNusa",
  description:
    "Pantau Last Known GPS, Overdue Watchdog, slider Check-In selesai melaut, ceklis bekal, dan arsip riwayat pelayaran.",
};

export default function PelayaranPage() {
  return (
    <>
      <WorkspaceHeader />
      <main className="flex-1 pb-10">
        <VoyageWorkspace />
      </main>
    </>
  );
}
