import {
  ArrowUpRight,
  Check,
  Fish,
  Ship,
  UsersRound,
} from "lucide-react";

const stats = [
  {
    label: "Total Pelayaran",
    value: "24 Trip",
    change: "+12%",
    Icon: Ship,
    tone: "border-blue-100 bg-linear-to-br from-white to-blue-100 text-blue-700",
  },
  {
    label: "Tingkat Keberhasilan",
    value: "92%",
    change: "+2%",
    Icon: Check,
    tone: "border-emerald-100 bg-linear-to-br from-white to-emerald-100 text-emerald-700",
  },
  {
    label: "Estimasi Profit Bulan Ini",
    value: "Rp 18.5M",
    change: "+15%",
    Icon: Fish,
    tone: "border-amber-200/80 bg-linear-to-br from-white to-orange-50 text-[#c2410c]",
  },
];

export default function DashboardStats() {
  return (
    <section aria-label="Ringkasan kinerja" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map(({ label, value, change, Icon, tone }) => (
        <article
          key={label}
          className={`flex min-h-19.5 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-xs ${tone}`}
        >
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
              label === "Tingkat Keberhasilan"
                ? "bg-emerald-500 text-white"
                : "bg-white/70"
            }`}
          >
            <Icon size={25} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold text-slate-700">{label}</p>
            <p className="text-xl font-extrabold leading-tight text-slate-900">{value}</p>
          </div>
          <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-1 text-[9px] font-extrabold text-emerald-700">
            <ArrowUpRight size={12} />
            {change}
          </span>
        </article>
      ))}

      <article className="flex min-h-19.5 items-center gap-3 rounded-2xl border border-navy-100 bg-linear-to-br from-white to-navy-50 px-3.5 py-3 shadow-xs">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/80 text-navy-700">
          <UsersRound size={25} fill="currentColor" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-slate-700">Okupansi Kapal</p>
          <div className="mt-0.5 flex items-center gap-2">
            <p className="text-xl font-extrabold leading-tight text-slate-900">85%</p>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-blue-200">
              <div className="h-full w-[85%] rounded-full bg-blue-600" />
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
