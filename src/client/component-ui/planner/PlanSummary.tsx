import { Check, FileText, MessageCircle, RefreshCw, TrendingUp } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import { Zone, profit, rupiah } from "@/lib/data";

export default function PlanSummary({
  zone,
  approved,
  onApprove,
  onEdit,
  onCopy,
  copied,
}: {
  zone: Zone;
  approved: boolean;
  onApprove: () => void;
  onEdit: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <Card className="flex flex-col justify-between">
      <div>
        <CardTitle icon={<FileText size={20} />}>3. Ringkasan Rencana</CardTitle>

        <dl className="divide-y divide-slate-100 text-sm">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-xs font-medium text-slate-500">Target Ikan</dt>
            <dd className="text-right font-extrabold text-slate-900">{zone.fish}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-xs font-medium text-slate-500">Pendapatan Kotor</dt>
            <dd className="font-extrabold text-slate-900">{rupiah(zone.gross)}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-xs font-medium text-slate-500">Biaya Modal</dt>
            <dd className="font-bold text-slate-600">{rupiah(zone.cost)}</dd>
          </div>
        </dl>

        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-emerald-200/80 bg-safe-50 px-4 py-3.5">
          <div>
            <p className="text-xs font-bold text-safe-700">Perkiraan Untung Bersih</p>
            <p className="mt-0.5 text-2xl font-extrabold text-safe-700">{rupiah(profit(zone))}</p>
          </div>
          <TrendingUp size={24} className="shrink-0 text-safe-700" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-4 space-y-2">
        <button
          type="button"
          onClick={onApprove}
          disabled={approved}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-sm font-extrabold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 disabled:bg-safe-700 disabled:text-white disabled:shadow-none"
        >
          <Check size={18} aria-hidden="true" />
          <span>{approved ? "Disetujui & Terkirim ke Posko ✓" : "Setujui Rencana Melaut"}</span>
        </button>

        <button
          type="button"
          onClick={onCopy}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-safe-50/70 px-4 py-2 text-xs font-bold text-safe-700 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
          <span>{copied ? "Pesan WA Tersalin ✓" : "Salin Info untuk WA Keluarga"}</span>
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
        >
          <RefreshCw size={14} className="text-navy-700" aria-hidden="true" />
          <span>Ubah Modal</span>
        </button>
      </div>
    </Card>
  );
}
