"use client";

import { ChevronDown, ChevronRight, Clock, Fuel, Hourglass, Ship, Snowflake, Sparkles } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import { SHIPS } from "@/lib/data";

export interface PlanForm {
  ship: string;
  diesel: number;
  ice: number;
  departure: string;
  duration: number;
}

const field =
  "flex min-h-11 min-w-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 focus-within:border-navy-700 focus-within:ring-2 focus-within:ring-navy-700/15";
const label = "mb-1.5 block text-xs font-bold text-slate-600";

export default function CapitalPanel({
  form,
  onChange,
  onAsk,
  loading,
}: {
  form: PlanForm;
  onChange: (f: PlanForm) => void;
  onAsk: () => void;
  loading: boolean;
}) {
  const set = <K extends keyof PlanForm>(k: K, v: PlanForm[K]) => onChange({ ...form, [k]: v });

  return (
    <Card>
      <CardTitle icon={<Ship size={20} />}>1. Modal &amp; Kapal</CardTitle>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.35fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <label className={label} htmlFor="kapal">Kapal</label>
          <div className={field}>
            <select
              id="kapal"
              value={form.ship}
              onChange={(e) => set("ship", e.target.value)}
              className="w-full min-w-0 appearance-none bg-transparent text-xs font-extrabold text-slate-900 outline-none sm:text-sm"
            >
              {SHIPS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <ChevronDown size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="solar">Solar</label>
          <div className={field}>
            <Fuel size={16} className="shrink-0 text-amber-600" aria-hidden="true" />
            <input
              id="solar"
              type="number"
              min={0}
              value={form.diesel}
              onChange={(e) => set("diesel", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-sm font-extrabold text-slate-900 outline-none"
            />
            <span className="text-xs font-semibold text-slate-500">L</span>
          </div>
        </div>

        <div>
          <label className={label} htmlFor="es">Es Batu</label>
          <div className={field}>
            <Snowflake size={16} className="shrink-0 text-sky-600" aria-hidden="true" />
            <input
              id="es"
              type="number"
              min={0}
              value={form.ice}
              onChange={(e) => set("ice", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-sm font-extrabold text-slate-900 outline-none"
            />
            <span className="text-xs font-semibold text-slate-500">Kg</span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <label className={label} htmlFor="jam">Jam Berangkat</label>
          <div className={field}>
            <Clock size={16} className="shrink-0 text-navy-600" aria-hidden="true" />
            <input
              id="jam"
              type="time"
              value={form.departure}
              onChange={(e) => set("departure", e.target.value)}
              className="w-full min-w-0 bg-transparent text-sm font-extrabold text-slate-900 outline-none"
            />
          </div>
        </div>

        <div>
          <label className={label} htmlFor="durasi">Lama Melaut</label>
          <div className={field}>
            <Hourglass size={16} className="shrink-0 text-navy-600" aria-hidden="true" />
            <input
              id="durasi"
              type="number"
              min={1}
              max={48}
              value={form.duration}
              onChange={(e) => set("duration", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-sm font-extrabold text-slate-900 outline-none"
            />
            <span className="text-xs font-semibold text-slate-500">Jam</span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={onAsk}
        disabled={loading}
        className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-sm font-extrabold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 disabled:opacity-70"
      >
        <Sparkles size={17} className={loading ? "animate-pulse" : ""} aria-hidden="true" />
        <span>{loading ? "Menghitung rute & untung…" : "Hitung Lokasi & Untung"}</span>
        {!loading && <ChevronRight size={17} aria-hidden="true" />}
      </button>
    </Card>
  );
}
