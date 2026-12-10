import { ChartNoAxesColumn, Clock3, Hourglass, Ship } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

export default function VoyageProgress() {
  return (
    <Card className="relative flex min-h-55 flex-col overflow-hidden">
      <CardTitle icon={<ChartNoAxesColumn size={20} />}>
        Progress Perjalanan
      </CardTitle>

      <div className="relative z-10 flex flex-1 items-center justify-between gap-3">
        <div className="relative grid h-32 w-32 shrink-0 place-items-center">
          <svg
            viewBox="0 0 120 120"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle cx="60" cy="60" r="49" fill="none" stroke="#dce6f5" strokeWidth="11" />
            <circle
              cx="60"
              cy="60"
              r="49"
              fill="none"
              stroke="#10b981"
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray="107.8 307.9"
            />
          </svg>
          <div className="text-center">
            <span className="block text-3xl font-extrabold text-ink">35%</span>
            <span className="text-[10px] font-semibold text-muted">perjalanan</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-4 border-l border-line pl-3">
          <div className="flex items-start gap-2">
            <Clock3 size={17} className="mt-0.5 shrink-0 text-ocean" />
            <div>
              <p className="text-[11px] text-muted">Waktu Berjalan</p>
              <p className="text-lg font-extrabold leading-tight text-ink">2j 15m</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Hourglass size={17} className="mt-0.5 shrink-0 text-ocean" />
            <div>
              <p className="text-[11px] text-muted">Sisa Estimasi</p>
              <p className="text-lg font-extrabold leading-tight text-ink">± 4j 15m</p>
            </div>
          </div>
        </div>
      </div>

      <svg
        viewBox="0 0 500 70"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-12 w-full"
        aria-hidden="true"
      >
        <path d="M0 27 Q70 5 140 29 T280 26 T420 29 T560 24 V70 H0Z" fill="#bfdbfe" opacity=".65" />
        <path d="M0 41 Q70 19 140 43 T280 40 T420 43 T560 38 V70 H0Z" fill="#3b82f6" opacity=".55" />
        <path d="M0 54 Q70 32 140 56 T280 53 T420 56 T560 51 V70 H0Z" fill="#0b4380" opacity=".8" />
      </svg>
      <Ship
        size={37}
        className="absolute bottom-2 right-6 z-10 text-[#082c58]"
        aria-hidden="true"
      />
    </Card>
  );
}
