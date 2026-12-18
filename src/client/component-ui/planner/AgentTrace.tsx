import { Check, ChevronDown, Clock, ShieldCheck } from "lucide-react";
import { Card } from "@/client/component-ui/Card";

export interface TraceStep {
  title: string;
  time: string;
  source: string;
}

export default function AgentTrace({
  steps,
  approved,
  approveTime,
}: {
  steps: TraceStep[];
  approved: boolean;
  approveTime: string;
}) {
  return (
    <Card className="py-3.5! sm:py-4!">
      <details className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2.5 select-none">
          <div className="flex items-center gap-2.5">
            <span
              className={`grid size-8 shrink-0 place-items-center rounded-xl ${
                approved ? "bg-safe-50 text-safe-700" : "bg-warn-50 text-amber-800"
              }`}
            >
              {approved ? (
                <ShieldCheck size={18} aria-hidden="true" />
              ) : (
                <Clock size={18} aria-hidden="true" />
              )}
            </span>
            <div>
              <p className="text-sm font-extrabold text-slate-900">
                {approved
                  ? "Rencana Disetujui & Terkirim ke Posko"
                  : "Menunggu Persetujuan Nakhoda"}
              </p>
              <p className="text-xs text-slate-500">
                {approved
                  ? "Jadwal melaut dan daftar bekal sudah tercatat."
                  : "Cuaca & harga TPI sudah dicek — tekan Setujui Rencana di atas sebelum melapor ke Posko."}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-navy-800 transition group-hover:bg-navy-50">
            <span>Lihat Rincian ({steps.length + 1})</span>
            <ChevronDown
              size={15}
              className="transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </span>
        </summary>

        <ol className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li
              key={s.title}
              className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-3"
            >
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-safe-700 text-white">
                <Check size={12} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900">{s.title}</p>
                <p className="text-[11px] font-medium text-slate-500">
                  Selesai · {s.time} WIB
                </p>
              </div>
            </li>
          ))}

          <li className="flex items-start gap-2.5 rounded-2xl bg-slate-50 px-3.5 py-3">
            <span
              className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-white ${
                approved ? "bg-safe-700" : "bg-amber-500"
              }`}
            >
              {approved ? (
                <Check size={12} aria-hidden="true" />
              ) : (
                <Clock size={12} aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-900">
                {approved ? "Disetujui Nakhoda" : "Izin Nakhoda"}
              </p>
              <p className="text-[11px] font-medium text-slate-500">{approveTime} WIB</p>
            </div>
          </li>
        </ol>
      </details>
    </Card>
  );
}
