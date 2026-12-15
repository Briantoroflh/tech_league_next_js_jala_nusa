"use client";

import { useState } from "react";
import { Compass, Send } from "lucide-react";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import CapitalPanel, { PlanForm } from "@/client/component-ui/planner/CapitalPanel";
import ZoneRecommendations from "@/client/component-ui/planner/ZoneRecommendations";
import SeaMap from "@/client/component-ui/planner/SeaMap";
import PlanSummary from "@/client/component-ui/planner/PlanSummary";
import AgentTrace from "@/client/component-ui/planner/AgentTrace";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";
import { ZONES, ZoneId, profit, rupiah } from "@/lib/data";

export default function PlannerClient() {
  const [form, setForm] = useState<PlanForm>({
    ship: "KM Bahari 02", diesel: 80, ice: 120, departure: "04:30", duration: 8,
  });
  const [selected, setSelected] = useState<ZoneId>("B");
  const [loading, setLoading] = useState(false);
  const [analysed, setAnalysed] = useState(true);
  const [approved, setApproved] = useState(false);
  const [copied, setCopied] = useState(false);

  const zone = ZONES.find((z) => z.id === selected)!;
  const departureHour = Number(form.departure.split(":")[0]) || 4;

  const askAI = async () => {
    setLoading(true);
    setAnalysed(false);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setAnalysed(true);
    setApproved(false);
  };

  const copyWhatsApp = async () => {
    const text =
      `Rencana melaut ${form.ship}\nBerangkat ${form.departure} WIB, ${form.duration} jam\n` +
      `Zona ${zone.id} (${zone.fish}) - ombak ${zone.wave} m, angin ${zone.wind} knot\n` +
      `Estimasi profit bersih ${rupiah(profit(zone))}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Compass size={26} strokeWidth={2} />}
          title="Perencana Melaut"
          subtitle="Rencanakan perjalanan yang aman dan menguntungkan"
        />
        <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end sm:gap-2.5">
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-emerald-200/20 bg-emerald-950/60 px-3 text-[11px] font-semibold text-emerald-100 backdrop-blur-xs sm:text-xs">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
            Marine API Terhubung
          </span>
          <span className="inline-flex h-8 items-center gap-2 rounded-full border border-white/15 bg-navy-950/45 px-3 text-[11px] font-semibold text-blue-50 backdrop-blur-xs sm:text-xs">
            <Send size={13} className="shrink-0 text-sky-200" />
            Pasar TPI Tersinkron
          </span>
        </div>
      </Header>
      <main className="mx-auto w-full max-w-400 space-y-3 p-3">
        <div className="grid gap-3 xl:grid-cols-[minmax(300px,1.25fr)_minmax(385px,1.7fr)_minmax(245px,1fr)]">
          <div className="space-y-3">
            <CapitalPanel form={form} onChange={setForm} onAsk={askAI} loading={loading} />
            <ZoneRecommendations zones={ZONES} selected={selected} onSelect={setSelected} done={analysed} />
          </div>
          <SeaMap
            zones={ZONES}
            selected={selected}
            onSelect={setSelected}
            dieselLiters={form.diesel}
          />
          <PlanSummary
            zone={zone}
            approved={approved}
            onApprove={() => setApproved(true)}
            onEdit={() => document.getElementById("kapal")?.focus()}
            onCopy={copyWhatsApp}
            copied={copied}
          />
        </div>

        <AgentTrace
          approved={approved}
          approveTime="04:15"
          steps={[
            { title: "Auto-Sync Pasar", time: "04:12", source: "AI Tool" },
            { title: "Cek Cuaca Open-Meteo", time: "04:13", source: "Marine API" },
            { title: "Hitung Untung Bersih", time: "04:14", source: "AI Engine" },
          ]}
        />

        <TideForecastCard compact externalHour={departureHour} />
      </main>
    </div>
  );
}
