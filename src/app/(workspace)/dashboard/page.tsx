import type { Metadata } from "next";
import ActiveVoyagePreview from "@/client/component-ui/dashboard/ActiveVoyagePreview";
import AssistantCard from "@/client/component-ui/dashboard/AssistantCard";
import DashboardHeaderClient from "@/client/component-client/DashboardHeaderClient";
import DashboardStats from "@/client/component-ui/dashboard/DashboardStats";
import NotificationsPanel from "@/client/component-ui/dashboard/NotificationsPanel";
import QuickActions from "@/client/component-ui/dashboard/QuickActions";
import WeatherMapCard from "@/client/component-ui/dashboard/WeatherMapCard";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";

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
        <TideForecastCard compact />
      </main>
    </div>
  );
}
