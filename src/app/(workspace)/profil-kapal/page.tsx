import type { Metadata } from "next";
import { Ship } from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { VesselManagementClient } from "@/client/vessel-management-client";

export const metadata: Metadata = {
  title: "Profil Kapal | JalaNusa",
  description: "Spesifikasi kapal, kapasitas palka es, konsumsi BBM, dan peran posko dermaga.",
};

export default function ProfilKapalPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Ship size={26} strokeWidth={2} />}
          title="Profil Kapal & Posko"
          subtitle="Data armada dari database, konsumsi BBM, dan pengalih peran"
        />
      </Header>

      <main className="mx-auto w-full max-w-400 p-3 sm:p-4">
        <VesselManagementClient />
      </main>
    </div>
  );
}
