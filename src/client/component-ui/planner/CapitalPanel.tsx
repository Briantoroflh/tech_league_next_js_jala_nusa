"use client";

import { CalendarDays, ChevronDown, Clock, Fuel, Hourglass, Snowflake, Sparkles, ChevronRight, Ship } from "lucide-react";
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
  "flex min-w-0 items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-2 focus-within:border-navy-700 focus-within:ring-2 focus-within:ring-navy-700/15";
const label = "mb-1 block text-xs font-semibold text-muted";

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
    <Card className="p-2!">
      <CardTitle icon={<Ship size={21} />}>Modal &amp; Kapal</CardTitle>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.45fr_1fr_1fr]">
        <div className="col-span-2 sm:col-span-1">
          <label className={label} htmlFor="kapal">Profil Kapal</label>
          <div className={field}>
            <Ship size={20} className="text-ocean-dark" />
            <select id="kapal" value={form.ship} onChange={(e) => set("ship", e.target.value)}
              className="w-full min-w-0 appearance-none bg-transparent text-[11px] font-bold outline-none">
              {SHIPS.map((s) => <option key={s}>{s}</option>)}
            </select>
            <ChevronDown size={16} className="shrink-0 text-muted" />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="solar">Solar</label>
          <div className={field}>
            <Fuel size={20} className="text-danger" />
            <input id="solar" type="number" min={0} value={form.diesel}
              onChange={(e) => set("diesel", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-xs font-bold outline-none" />
            <span className="text-xs text-muted">Liter</span>
          </div>
        </div>
        <div>
          <label className={label} htmlFor="es">Es Batu</label>
          <div className={field}>
            <Snowflake size={20} className="text-ocean" />
            <input id="es" type="number" min={0} value={form.ice}
              onChange={(e) => set("ice", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-xs font-bold outline-none" />
            <span className="text-xs text-muted">Kg</span>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 min-[380px]:grid-cols-[1fr_1.2fr]">
        <div>
          <label className={label} htmlFor="jam">Jam Berangkat</label>
          <div className={field}>
            <Clock size={20} className="text-ocean" />
            <input id="jam" type="time" value={form.departure}
              onChange={(e) => set("departure", e.target.value)}
              className="w-full min-w-0 bg-transparent text-xs font-bold outline-none" />
            <CalendarDays size={18} className="shrink-0 text-muted" />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="durasi">Durasi Melaut</label>
          <div className={field}>
            <Hourglass size={20} className="text-ocean" />
            <input id="durasi" type="number" min={1} max={48} value={form.duration}
              onChange={(e) => set("duration", +e.target.value)}
              className="w-full min-w-0 bg-transparent text-xs font-bold outline-none" />
            <span className="text-xs text-muted">Jam</span>
          </div>
        </div>
      </div>

      <button onClick={onAsk} disabled={loading}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] py-2.5 text-sm font-extrabold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 disabled:opacity-70">
        <Sparkles size={18} className={loading ? "animate-pulse" : ""} />
        {loading ? "AI sedang menganalisis…" : "Tanya AI: Cari Lokasi & Ikan"}
        {!loading && <ChevronRight size={18} />}
      </button>
    </Card>
  );
}
