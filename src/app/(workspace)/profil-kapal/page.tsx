import type { Metadata } from "next";
import { ProfilKapalHeader } from "@/client/components/profil-kapal-header";
import { VesselManagementClient } from "@/client/vessel-management-client";

export const metadata: Metadata = {
  title: "Profil & Pengelolaan Kapal | JalaNusa",
  description: "Spesifikasi kapal, kapasitas palka es, konsumsi BBM, dan peran posko dermaga.",
};

export default function ProfilKapalPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <ProfilKapalHeader />

      <main className="mx-auto w-full max-w-400 p-3 sm:p-4">
        <VesselManagementClient />
      </main>
    </div>
  );
}
