import { Check, CircleDollarSign, ClipboardCheck } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

export default function ReturnCheckIn({
  returnConfirmed,
  onReturnChange,
  profit,
  onProfitChange,
  checkedIn,
  onConfirm,
}: {
  returnConfirmed: boolean;
  onReturnChange: (confirmed: boolean) => void;
  profit: string;
  onProfitChange: (value: string) => void;
  checkedIn: boolean;
  onConfirm: () => void;
}) {
  return (
    <Card>
      <CardTitle icon={<ClipboardCheck size={20} />}>
        Check-In Selesai Melaut
      </CardTitle>

      <p className="mb-3 text-[11px] leading-relaxed text-muted">
        Setelah kembali ke dermaga, geser tombol dan konfirmasi hasil perjalanan.
      </p>

      <button
        type="button"
        aria-pressed={returnConfirmed}
        onClick={() => onReturnChange(!returnConfirmed)}
        className={`flex w-full items-center justify-between gap-2 rounded-full px-3 py-2 text-left text-xs font-bold text-white transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
          returnConfirmed ? "bg-emerald-500" : "bg-slate-400"
        }`}
      >
        <span className="flex items-center gap-2">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-white/20">
            <Check size={13} />
          </span>
          Kapal Sudah Kembali
        </span>
        <span
          className={`grid h-7 w-7 place-items-center rounded-full bg-white text-emerald-600 shadow transition-transform ${
            returnConfirmed ? "translate-x-0" : "-translate-x-1"
          }`}
        >
          <Check size={17} strokeWidth={3} />
        </span>
      </button>

      <label className="mt-3 block">
        <span className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-ink">
          <CircleDollarSign size={15} className="text-emerald-700" />
          Profit Aktual <span className="font-normal text-muted">(Opsional)</span>
        </span>
        <span className="flex overflow-hidden rounded-lg border border-line bg-white focus-within:border-ocean focus-within:ring-2 focus-within:ring-ocean/15">
          <span className="border-r border-line bg-slate-50 px-2.5 py-2 text-xs font-bold text-ink">
            Rp
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={profit}
            onChange={(event) => onProfitChange(event.target.value)}
            aria-label="Profit aktual dalam rupiah"
            className="min-w-0 flex-1 bg-transparent px-2.5 py-2 text-xs font-bold text-ink outline-none"
          />
        </span>
      </label>

      <button
        type="button"
        disabled={!returnConfirmed || checkedIn}
        onClick={onConfirm}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-3 py-2.5 text-xs font-extrabold text-[#0e1636] shadow-sm shadow-orange-500/20 transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 disabled:cursor-not-allowed disabled:bg-safe-700 disabled:text-white disabled:opacity-65 disabled:shadow-none"
      >
        <Check size={16} />
        {checkedIn ? "Check-In Terkirim" : "Konfirmasi Check-In"}
      </button>

      {checkedIn && (
        <p role="status" className="mt-2 text-center text-[10px] font-semibold text-emerald-700">
          Check-in perjalanan berhasil dikonfirmasi.
        </p>
      )}
    </Card>
  );
}
