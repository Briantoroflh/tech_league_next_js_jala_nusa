import { AlertCircle, Bot, Check, ChevronDown, Clock } from "lucide-react";
import { Card } from "@/client/component-ui/Card";

export interface TraceStep {
  title: string;
  time: string;
  source: string;
}

export default function AgentTrace({ steps, approved, approveTime }: { steps: TraceStep[]; approved: boolean; approveTime: string }) {
  return (
    <Card className="p-2!">
      <div className="mb-2 flex items-center gap-2">
        <Bot size={23} className="text-ink" />
        <h2 className="text-base font-extrabold">Live Agent Trace</h2>
        <span className="flex items-center gap-1.5 rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-green-800">
          <i className="h-2 w-2 rounded-full bg-safe" /> Live
        </span>
        <button className="ml-auto flex items-center gap-1 text-xs font-bold text-ocean-dark">
          Lihat Detail Log <ChevronDown size={16} />
        </button>
      </div>

      <ol className="grid gap-6 md:grid-cols-4">
        {steps.map((s) => (
          <li key={s.title} className="relative">
            <div className="mb-2 flex items-center">
                <span className="z-10 flex h-6 w-6 items-center justify-center rounded-full bg-lagoon text-white"><Check size={14} /></span>
              <span className="ml-1 hidden h-0.5 flex-1 bg-lagoon md:block" />
            </div>
            <p className="text-sm font-extrabold">{s.title}</p>
            <p className="text-xs text-muted">Selesai • {s.time} WIB</p>
            <p className="text-xs text-muted/80">({s.source})</p>
          </li>
        ))}

        <li>
          <div className="mb-2 flex items-center">
            <span className={`flex h-6 w-6 items-center justify-center rounded-full text-white ${approved ? "bg-lagoon" : "bg-amber-500"}`}>
              {approved ? <Check size={18} /> : <Clock size={18} />}
            </span>
            <span className={`ml-1 hidden h-0.5 flex-1 md:block ${approved ? "bg-lagoon" : "bg-amber-300"}`} />
          </div>
          <p className="text-sm font-extrabold">{approved ? "Rencana Disetujui Nakhoda" : "Menunggu Persetujuan Nakhoda"}</p>
          <p className="text-xs text-muted">{approveTime} WIB</p>
          <p className="text-xs text-muted/80">(HITL)</p>
        </li>
      </ol>

      <div className={`mt-3 flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-semibold ${approved ? "border-mint-line bg-mint text-safe-700" : "border-amber-200 bg-amber-soft text-amber-950"}`}
        role="status">
        <AlertCircle size={22} className={approved ? "text-lagoon" : "text-amber-500"} />
        {approved
          ? "Rencana tersimpan dan laporan sudah dikirim ke Posko."
          : "AI menunggu persetujuan Anda sebelum menyimpan rencana dan mengirim laporan ke Posko."}
      </div>
    </Card>
  );
}
