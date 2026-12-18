import { Check, Crosshair, Waves, XCircle } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import { Zone, ZoneId, profit, rupiah } from "@/lib/data";

const badge = {
  AMAN: "bg-safe-50 text-safe-700",
  WASPADA: "bg-warn-50 text-amber-800",
  BAHAYA: "bg-danger-50 text-danger-500",
} as const;

export default function ZoneRecommendations({
  zones,
  selected,
  onSelect,
  done,
}: {
  zones: Zone[];
  selected: ZoneId;
  onSelect: (id: ZoneId) => void;
  done: boolean;
}) {
  return (
    <Card>
      <CardTitle
        icon={<Crosshair size={20} />}
        aside={
          <span className="inline-flex items-center gap-1 rounded-full bg-safe-50 px-2.5 py-1 text-xs font-bold text-safe-700">
            {done ? (
              <>
                Cuaca Terbaru <Check size={13} aria-hidden="true" />
              </>
            ) : (
              "Mengecek…"
            )}
          </span>
        }
      >
        2. Pilih Zona Aman
      </CardTitle>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {zones.map((z) => {
          const active = z.id === selected;
          return (
            <button
              key={z.id}
              type="button"
              disabled={z.avoided}
              onClick={() => onSelect(z.id)}
              aria-pressed={active}
              className={`relative flex min-w-0 flex-col justify-between rounded-2xl border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${
                active
                  ? "border-navy-700 bg-navy-50/70 shadow-xs"
                  : "border-slate-200 bg-slate-50/60"
              } ${
                z.avoided
                  ? "cursor-not-allowed border-rose-200 bg-danger-50/70 opacity-85"
                  : "hover:border-navy-300"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-1.5">
                <h3 className="text-sm font-extrabold text-slate-900">Zona {z.id}</h3>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${badge[z.status]}`}>
                  {z.status}
                </span>
              </div>

              <div className="mt-2 space-y-1">
                <p className="text-xs font-bold leading-snug text-slate-800">{z.fish}</p>
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Waves size={13} className="shrink-0 text-navy-600" aria-hidden="true" />
                  Ombak {z.wave.toString().replace(".", ",")} m
                </p>
              </div>

              {z.avoided ? (
                <p className="mt-3 flex items-center gap-1 border-t border-rose-200 pt-2 text-xs font-bold text-danger-500">
                  <XCircle size={14} aria-hidden="true" />
                  Ombak Tinggi
                </p>
              ) : (
                <div className="mt-3 border-t border-slate-200/80 pt-2">
                  <span className="block text-[11px] font-medium text-slate-500">Est. Untung</span>
                  <span className="block text-sm font-extrabold text-safe-700">{rupiah(profit(z))}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
