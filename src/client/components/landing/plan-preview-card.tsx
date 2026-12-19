import { Clock, Fish, Fuel, Snowflake, Wind } from "lucide-react";
import { demoPlanPreview as plan, formatRupiah, formatWave } from "@/client/lib/demo-data";

export function PlanPreviewCard() {
  return (
    <section
      aria-labelledby="plan-title"
      className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
          Cuplikan Rencana
        </h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-50 px-2.5 py-1 text-xs font-semibold text-safe-700">
          <span className="size-2 rounded-full bg-safe-700" aria-hidden />
          Ombak {formatWave(plan.waveHeightM)} Aman
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p id="plan-title" className="text-2xl font-extrabold tracking-tight text-slate-900">
            {plan.zone}
          </p>
          <p className="text-sm text-slate-500">{plan.area}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-extrabold tracking-tight text-safe-700 sm:text-[28px]">
            {formatRupiah(plan.netProfit)}
          </p>
          <p className="text-xs text-slate-500">Estimasi untung bersih</p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-2 min-[390px]:grid-cols-3">
        <Stat icon={<Fish className="size-4" />} label="Target" value={plan.targets.join(" & ")} />
        <Stat icon={<Wind className="size-4" />} label="Angin" value={`${plan.windKnot} knot`} />
        <Stat
          icon={<Clock className="size-4" />}
          label="Jadwal"
          value={`${plan.departure}–${plan.returnEta}`}
        />
      </dl>

      <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm">
        <p className="mb-2 text-xs font-semibold text-slate-500">Hitungan transparan</p>
        <Row label="Pendapatan kotor" value={formatRupiah(plan.grossIncome)} />
        <Row
          icon={<Fuel className="size-3.5" />}
          label="Solar pergi-pulang"
          value={`− ${formatRupiah(plan.fuelCost)}`}
          muted
        />
        <Row
          icon={<Snowflake className="size-3.5" />}
          label="Es batu"
          value={`− ${formatRupiah(plan.iceCost)}`}
          muted
        />
        <div className="my-2 border-t border-dashed border-slate-300" />
        <Row label="Untung bersih" value={formatRupiah(plan.netProfit)} strong />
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
            ? "font-extrabold text-safe-700"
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
