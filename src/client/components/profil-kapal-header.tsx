"use client";

import { Ship } from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { useVesselSession } from "@/client/vessel-session-provider";

export function ProfilKapalHeader() {
  const { activeRole } = useVesselSession();
  const isPetugas = activeRole === "PETUGAS_DERMAGA";

  return (
    <Header>
      <HeaderTitle
        icon={<Ship size={26} strokeWidth={2} />}
        title={isPetugas ? "Pengelolaan Kapal" : "Profil Kapal & Posko"}
        subtitle={
          isPetugas
            ? "Kelola armada terdaftar, spesifikasi kapal, konsumsi BBM, dan peran posko"
            : "Data armada dari database, konsumsi BBM, dan pengalih peran"
        }
      />
    </Header>
  );
}
