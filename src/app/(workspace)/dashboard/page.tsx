import type { Metadata } from "next";
import { CheckCircle2, Clock3, Sunrise } from "lucide-react";
import ActiveVoyagePreview from "@/client/component-ui/dashboard/ActiveVoyagePreview";
import AssistantCard from "@/client/component-ui/dashboard/AssistantCard";
import DashboardStats from "@/client/component-ui/dashboard/DashboardStats";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import NotificationsPanel from "@/client/component-ui/dashboard/NotificationsPanel";
import QuickActions from "@/client/component-ui/dashboard/QuickActions";
import WeatherMapCard from "@/client/component-ui/dashboard/WeatherMapCard";

export const metadata: Metadata = {
  title: "Dashboard Maritim | JalaNusa",
  description: "Ringkasan perjalanan, cuaca, dan informasi maritim JalaNusa.",
};

export default function DashboardPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Sunrise size={42} strokeWidth={1.8} />}
          title="Selamat Pagi, Pak Budi!"
          subtitle="Semoga perjalanan hari ini lancar dan aman di lautan."
        />
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-100/20 bg-emerald-950/60 px-3 py-1.5 text-[10px] font-bold sm:px-4 sm:text-xs">
            <CheckCircle2 size={14} className="text-emerald-300" />
            Sistem Normal
          </span>
          <div className="flex items-center gap-2 px-1">
            <Clock3 size={19} className="text-blue-100" />
            <span>
              <span className="block text-[11px] font-bold leading-tight sm:text-xs">
                07:45 WIB
              </span>
              <span className="block text-[9px] leading-tight text-blue-100/75 sm:text-[10px]">
                Sen, 9 Des 2026
              </span>
            </span>
          </div>
        </div>
      </Header>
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
