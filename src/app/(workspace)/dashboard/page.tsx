import type { Metadata } from "next";
import ActiveVoyagePreview from "@/client/components/dashboard/active-voyage-preview";
import AssistantCard from "@/client/components/dashboard/assistant-card";
import DashboardHeaderClient from "@/client/dashboard-header-client";
import DashboardStats from "@/client/components/dashboard/dashboard-stats";
import NotificationsPanel from "@/client/components/dashboard/notifications-panel";
import QuickActions from "@/client/components/dashboard/quick-actions";
import WeatherMapCard from "@/client/components/dashboard/weather-map-card";

export const metadata: Metadata = {
  title: "Dashboard Maritim | JalaNusa",
  description: "Ringkasan perjalanan, cuaca, dan informasi maritim JalaNusa.",
};

export default function DashboardPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <DashboardHeaderClient />
      <main className="mx-auto w-full max-w-400 space-y-3 p-3">
        <DashboardStats />
        <section className="grid gap-3 xl:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)_minmax(220px,0.95fr)]">
          <WeatherMapCard />
          <QuickActions />
          <AssistantCard />
        </section>
        <section className="grid gap-3 xl:grid-cols-[minmax(0,1.75fr)_minmax(300px,1fr)]">
          <ActiveVoyagePreview />
          <NotificationsPanel />
        </section>
      </main>
    </div>
  );
}
