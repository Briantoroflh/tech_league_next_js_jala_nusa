import type { Metadata } from "next";
import ProfilKapalClient from "@/client/profil-kapal-client";

export const metadata: Metadata = {
  title: "Profil Kapal | JalaNusa",
  description: "Data kapal, kapasitas tangki solar, dan kontak Posko Dermaga.",
};

export default function ProfilKapalPage() {
  return <ProfilKapalClient />;
}
