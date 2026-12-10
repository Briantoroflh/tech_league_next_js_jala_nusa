import { ArrowRight, Check, Clock3, History, Ship } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

const voyages = [
  {
    id: "#JN-2026-040",
    status: "Selesai",
    statusClass: "bg-emerald-100 text-emerald-800",
    zone: "Zona B",
    date: "6 Des 2026",
    profit: "Rp 1.280.000",
    duration: "4j 12m",
  },
  {
    id: "#JN-2026-039",
    status: "Terlambat",
    statusClass: "bg-rose-100 text-rose-700",
    zone: "Zona C",
    date: "3 Des 2026",
    profit: "Rp 850.000",
    duration: "6j 30m",
  },
  {
    id: "#JN-2026-038",
    status: "Selesai",
    statusClass: "bg-emerald-100 text-emerald-800",
    zone: "Zona A",
    date: "1 Des 2026",
    profit: "Rp 1.100.000",
    duration: "5j 22m",
  },
];

export default function RecentVoyages() {
  return (
    <Card>
      <div id="riwayat-terbaru" className="sr-only" />
      <CardTitle
        icon={<History size={20} />}
        aside={
          <a
            href="#riwayat-terbaru"
            className="flex items-center gap-1 text-[10px] font-bold text-ocean hover:text-ocean-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            Lihat Semua <ArrowRight size={13} />
          </a>
        }
      >
        Riwayat Terbaru
      </CardTitle>

      <ul className="divide-y divide-line">
        {voyages.map((voyage) => (
          <li key={voyage.id} className="flex items-center gap-2 py-2 first:pt-0 last:pb-0">
            <span className="grid h-10 w-11 shrink-0 place-items-center overflow-hidden rounded-md bg-linear-to-br from-sky-200 via-blue-400 to-blue-800 text-white">
              <Ship size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-extrabold text-ink">{voyage.id}</span>
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${voyage.statusClass}`}>
                  {voyage.status}
                </span>
              </div>
              <p className="mt-0.5 text-[9px] text-muted">
                {voyage.zone} · {voyage.date}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-extrabold text-ink">{voyage.profit}</p>
              <p className="mt-0.5 flex items-center justify-end gap-1 text-[9px] text-muted">
                {voyage.status === "Selesai" ? (
                  <Check size={11} className="text-emerald-600" />
                ) : (
                  <Clock3 size={11} className="text-rose-500" />
                )}
                {voyage.duration}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}
