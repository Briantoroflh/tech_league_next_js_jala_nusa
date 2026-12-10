import { BarChart3, Check, Coins, FileText, RefreshCw, Target, Trophy, TrendingUp, MessageCircle } from "lucide-react";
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
    <Card>
      <CardTitle icon={<FileText size={21} />}>Ringkasan Rencana</CardTitle>

      <dl className="space-y-3">
        <div className="flex items-start gap-3 border-b border-line pb-3">
          <Target size={24} className="mt-1 shrink-0 text-danger" />
          <div>
            <dt className="text-xs text-ocean-dark">Target Ikan</dt>
            <dd className="text-sm font-extrabold">{zone.fish}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <BarChart3 size={24} className="mt-1 shrink-0 text-ocean" />
          <div>
            <dt className="text-xs text-ocean-dark">Pendapatan Kotor</dt>
            <dd className="text-lg font-extrabold">{rupiah(zone.gross)}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Coins size={24} className="mt-1 shrink-0 text-amber-500" />
          <div>
            <dt className="text-xs text-ocean-dark">Biaya Operasional</dt>
            <dd className="text-lg font-extrabold">{rupiah(zone.cost)}</dd>
          </div>
        </div>
      </dl>

      <div className="mt-4 flex items-center gap-3 rounded-lg border border-mint-line bg-mint p-3">
        <Trophy size={34} className="shrink-0 text-amber-500" />
        <div>
          <p className="text-xs font-bold text-lagoon-dark">Estimasi Profit Bersih</p>
          <p className="text-2xl font-extrabold text-lagoon-dark">{rupiah(profit(zone))}</p>
        </div>
        <TrendingUp size={23} className="ml-auto shrink-0 text-lagoon" />
      </div>

      <button onClick={onApprove} disabled={approved}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-lagoon py-2.5 text-sm font-bold text-white transition hover:bg-lagoon-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:bg-safe">
        <Check size={18} /> {approved ? "Rencana Disetujui" : "Setujui Rencana Melaut"}
      </button>
      <button onClick={onEdit}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-lagoon/40 py-2 text-sm font-bold hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon">
        <RefreshCw size={16} className="text-lagoon" /> Ubah Modal
      </button>
      <button onClick={onCopy}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-ocean/30 py-2 text-xs font-semibold hover:bg-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean">
        <MessageCircle size={18} className="shrink-0 text-safe" /> {copied ? "Tersalin ke clipboard" : "Salin Info untuk WhatsApp Keluarga"}
      </button>
    </Card>
  );
}
