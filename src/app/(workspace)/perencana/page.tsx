import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { PlannerWorkspace } from "@/client/planner-workspace";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";

export const metadata: Metadata = {
  title: "Perencana Melaut — JalaNusa",
  description:
    "Atur modal melaut, cek peta cuaca laut, harga ikan TPI, dan setujui rencana sebelum berangkat.",
};

export default function PerencanaPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Compass size={26} strokeWidth={2} />}
          title="Perencana Melaut"
          subtitle="Atur solar, es, dan pilih zona aman sebelum berangkat"
        />
      </Header>
      <main className="flex-1 pb-10">
        <PlannerWorkspace />
      </main>
    </div>
  );
}
