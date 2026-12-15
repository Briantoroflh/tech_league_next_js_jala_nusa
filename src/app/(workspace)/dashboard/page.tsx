import type { Metadata } from "next";
import DashboardClient from "@/client/component-client/DashboardClient";
import DashboardHeaderClient from "@/client/component-client/DashboardHeaderClient";

export const metadata: Metadata = {
  title: "Dashboard Maritim | JalaNusa",
  description: "Ringkasan perjalanan, cuaca, dan informasi maritim JalaNusa.",
};

export default function DashboardPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <DashboardHeaderClient />
      <DashboardClient />
    </div>
  );
}
