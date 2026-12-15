"use client";

import { Clock, Fish, Fuel, Snowflake, TrendingUp, Wind } from "lucide-react";
import { demoPlanPreview, formatRupiah, formatWave } from "@/lib/demo-data";
import { useLandingDemo } from "./landing-demo-context";

export function PlanPreviewCard() {
  const { active } = useLandingDemo();
  const status = active.result.waveStatus;

  const badgeClass =
    status === "aman"
      ? "bg-safe-50 text-safe-700"
      : status === "waspada"
        ? "bg-warn-50 text-amber-800"
        : "bg-danger-50 text-danger-500";
  const dotClass =
    status === "aman"
      ? "bg-safe-700"
      : status === "waspada"
        ? "bg-amber-600"
        : "bg-danger-500";
  const statusText =
    status === "aman" ? "Aman" : status === "waspada" ? "Waspada" : "Bahaya";

  return (
    <section
      aria-labelledby="plan-title"
      className="rounded-3xl border border-slate-200/90 bg-white/95 p-5 shadow-lg shadow-navy-950/15 backdrop-blur-md sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
          Cuplikan Rencana · {active.zone.code}
        </h2>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass}`}
        >
          <span className={`size-2 rounded-full ${dotClass}`} aria-hidden />
          Ombak {formatWave(active.result.waveM)} {statusText}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p id="plan-title" className="text-2xl font-extrabold tracking-tight text-slate-900">
            {active.zone.code}
          </p>
          <p className="text-sm text-slate-500">{active.zone.name}</p>
        </div>
        <div className="text-right">
          <div className="flex items-baseline justify-end gap-1">
            <p className="text-2xl font-extrabold tracking-tight text-safe-700 sm:text-[28px]">
              {formatRupiah(active.result.netProfit)}
            </p>
            <span className="text-xs font-semibold text-slate-400">/ trip</span>
          </div>
          <p className="text-xs text-slate-500">Estimasi untung bersih</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2 min-[390px]:grid-cols-3">
        <Stat
          icon={<Fish className="size-4" />}
          label="Target"
          value={active.zone.fish.join(" & ")}
        />
        <Stat
          icon={<Wind className="size-4" />}
          label="Angin"
          value={`${active.result.windKnot} knot`}
        />
        <Stat
          icon={<Clock className="size-4" />}
          label="Jadwal"
          value={`${demoPlanPreview.departure}–${demoPlanPreview.returnEta}`}
        />
      </dl>

      <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/90 p-4 text-sm">
        <p className="mb-2 text-xs font-semibold text-slate-500">Hitungan transparan</p>
        <Row label="Pendapatan kotor" value={formatRupiah(active.result.grossIncome)} />
        <Row
          icon={<Fuel className="size-3.5" />}
          label="Solar pergi-pulang"
          value={`− ${formatRupiah(active.result.fuelCost)}`}
          muted
        />
        <Row
          icon={<Snowflake className="size-3.5" />}
          label="Es batu"
          value={`− ${formatRupiah(active.result.iceCost)}`}
          muted
        />
        <div className="my-2 border-t border-dashed border-slate-300" />
        <Row
          icon={<TrendingUp className="size-3.5 text-safe-700" />}
          label="Untung bersih"
          value={formatRupiah(active.result.netProfit)}
          strong
        />
      </div>
    </section>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white px-3 py-2.5">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
        <span className="text-navy-500" aria-hidden>
          {icon}
        </span>
        {label}
      </dt>
      <dd className="mt-1 text-[13px] font-bold leading-tight text-slate-900">{value}</dd>
    </div>
  );
}

function Row({
  icon,
  label,
  value,
  muted,
  strong,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
  muted?: boolean;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-0.5">
      <span
        className={`flex items-center gap-1.5 ${strong ? "font-bold text-slate-900" : "text-slate-600"}`}
      >
        {icon && (
          <span className="text-slate-400" aria-hidden>
            {icon}
          </span>
        )}
        {label}
      </span>
      <span
        className={
          strong
            ? "inline-flex items-center gap-1 font-extrabold text-safe-700"
            : muted
              ? "font-semibold text-slate-500"
              : "font-semibold text-slate-900"
        }
      >
        {value}
      </span>
    </div>
  );
}
