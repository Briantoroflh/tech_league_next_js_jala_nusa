import { Check, Crosshair, Fish, Waves, XCircle } from "lucide-react";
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
    <Card className="p-2!">
      <CardTitle
        icon={<Crosshair size={21} />}
        aside={
          <span className="flex items-center gap-1 rounded-full bg-mint px-2 py-1 text-[10px] font-semibold text-green-800">
            {done ? <>AI Analysis Selesai <Check size={12} /></> : "Menganalisis…"}
          </span>
        }
      >
        Rekomendasi Zona
      </CardTitle>

      <div className="grid grid-cols-1 gap-2 min-[440px]:grid-cols-3">
        {zones.map((z) => {
          const active = z.id === selected;
          return (
            <button
              key={z.id}
              disabled={z.avoided}
              onClick={() => onSelect(z.id)}
              aria-pressed={active}
              className={`relative flex min-w-0 flex-col items-center rounded-xl border-2 px-1.5 pt-2 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700
                ${active ? "border-navy-700 bg-navy-50/75 shadow-xs" : "border-line bg-slate-50/80"}
                ${z.avoided ? "cursor-not-allowed border-red-200 bg-danger-soft" : "hover:border-navy-200"}`}
            >
              {active && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-safe-700 text-white shadow-xs">
                <Check size={13} />
                </span>
              )}
              <h3 className="text-xs font-extrabold">Zona {z.id}</h3>
              {/* Ganti ikon dengan gambar ikan di /public/ikan/*.png */}
              <Fish size={28} className="my-0.5 text-slate-500" strokeWidth={1.5} />
              <p className="text-[10px] font-bold leading-tight">{z.fish}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[8px] text-muted">
                <Waves size={10} className="shrink-0 text-ocean" /> Ombak: {z.wave.toString().replace(".", ",")} m
              </p>
              <span className={`mt-1 rounded-full px-2.5 py-0.5 text-[9px] font-extrabold ${badge[z.status]}`}>
                {z.status}
              </span>

              {z.avoided ? (
                <span className="mt-1.5 flex w-full items-center justify-center gap-1 border-t border-red-200 py-1.5 text-[11px] font-bold text-danger">
                <XCircle size={13} /> Dihindari AI
                </span>
              ) : (
                <span className="mt-1.5 w-full pb-1.5">
                  <span className="block text-[8px] font-semibold leading-tight text-muted">Estimasi Untung Bersih</span>
                  <span className="block text-[13px] font-extrabold text-lagoon-dark">{rupiah(profit(z))}</span>
                </span>
              )}
            </button>
          );
        })}
      </div>
    </Card>
  );
}
