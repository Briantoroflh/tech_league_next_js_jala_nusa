import type { Metadata } from "next";
import { Ship } from "lucide-react";
import { VoyageWorkspace } from "@/client/voyage-workspace";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";

export const metadata: Metadata = {
  title: "Pelayaran Aktif — JalaNusa",
  description:
    "Pantau lokasi terakhir kapal, pengingat telat pulang, ceklis bekal, dan lapor pulang.",
};

export default function PelayaranPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Ship size={26} strokeWidth={2} />}
          title="Pelayaran Aktif"
          subtitle="Pantau lokasi kapal, cek bekal, dan lapor saat sudah pulang"
        />
      </Header>
      <main className="flex-1 pb-10">
        <VoyageWorkspace />
      </main>
    </div>
  );
}
