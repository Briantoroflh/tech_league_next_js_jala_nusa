"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Loader2, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import type {
  OfficerActiveVoyage,
  OfficerOverdueAlert,
} from "@/client/lib/officer-dashboard-api";

export type OfficerDialogAction =
  | { type: "verify_alert"; alert: OfficerOverdueAlert }
  | { type: "escalate_sar"; alert: OfficerOverdueAlert }
  | { type: "checkin_trip"; voyage: OfficerActiveVoyage };

interface OfficerActionDialogProps {
  action: OfficerDialogAction | null;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirmVerifyAlert: (alertId: number, notes: string) => Promise<void>;
  onConfirmEscalateSar: (alertId: number, notes: string) => Promise<void>;
  onConfirmCheckinTrip: (tripId: number, actualProfit: number) => Promise<void>;
}

export function OfficerActionDialog({
  action,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirmVerifyAlert,
  onConfirmEscalateSar,
  onConfirmCheckinTrip,
}: OfficerActionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (action) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [action]);

  const actionKey = action
    ? action.type === "checkin_trip"
      ? `checkin-${action.voyage.tripId}`
      : `${action.type}-${action.alert.alertId}`
    : "empty";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="officer-action-dialog-title"
      onCancel={(e) => {
        if (isSubmitting) {
          e.preventDefault();
          return;
        }
        onClose();
      }}
      className="m-auto w-[min(94vw,30rem)] overscroll-contain rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl backdrop:bg-navy-950/60 backdrop:backdrop-blur-xs sm:p-6"
    >
      {action && (
        <OfficerActionDialogForm
          key={actionKey}
          action={action}
          isSubmitting={isSubmitting}
          errorMessage={errorMessage}
          onClose={onClose}
          onConfirmVerifyAlert={onConfirmVerifyAlert}
          onConfirmEscalateSar={onConfirmEscalateSar}
          onConfirmCheckinTrip={onConfirmCheckinTrip}
        />
      )}
    </dialog>
  );
}

function OfficerActionDialogForm({
  action,
  isSubmitting,
  errorMessage,
  onClose,
  onConfirmVerifyAlert,
  onConfirmEscalateSar,
  onConfirmCheckinTrip,
}: Omit<OfficerActionDialogProps, "action"> & {
  action: OfficerDialogAction;
}) {
  const [notes, setNotes] = useState("");
  const [actualProfitInput, setActualProfitInput] = useState(() =>
    action.type === "checkin_trip"
      ? String(Math.max(0, action.voyage.estimatedNetProfit))
      : "",
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (action.type === "verify_alert") {
      await onConfirmVerifyAlert(action.alert.alertId, notes.trim());
    } else if (action.type === "escalate_sar") {
      await onConfirmEscalateSar(action.alert.alertId, notes.trim());
    } else {
      const parsed = Math.max(0, Math.round(Number(actualProfitInput) || 0));
      await onConfirmCheckinTrip(action.voyage.tripId, parsed);
    }
  };

  const isSar = action.type === "escalate_sar";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`grid size-10 shrink-0 place-items-center rounded-xl ${
              isSar
                ? "bg-red-100 text-red-700"
                : "bg-safe-50 text-safe-700"
            }`}
          >
            {isSar ? (
              <ShieldAlert className="size-5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h1
              id="officer-action-dialog-title"
              className="text-base font-extrabold text-slate-900"
            >
              {action.type === "verify_alert"
                ? "Verifikasi Kapal Sudah Sandar"
                : action.type === "escalate_sar"
                  ? "Konfirmasi Eskalasi SAR"
                  : "Konfirmasi Sandar (Officer Override)"}
            </h1>
            <p className="text-xs text-slate-500">
              {action.type === "checkin_trip"
                ? `${action.voyage.vesselName} · ${action.voyage.captainName}`
                : `${action.alert.vesselName} · ${action.alert.captainName} (${action.alert.tripCode})`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Tutup dialog"
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {action.type === "escalate_sar" ? (
        <div className="rounded-2xl border border-red-200 bg-red-50/70 p-3.5 text-xs leading-relaxed text-red-900">
          Status alert akan dinaikkan ke <strong>ESCALATED_SAR</strong> dan
          tetap tampil di panel prioritas Tier 2 hingga kapal dikonfirmasi
          selamat. Pastikan upaya kontak radio/telepon ke nakhoda telah
          dilakukan.
        </div>
      ) : action.type === "verify_alert" ? (
        <div className="rounded-2xl border border-emerald-200 bg-safe-50/70 p-3.5 text-xs leading-relaxed text-emerald-900">
          Alert akan ditutup sebagai <strong>VERIFIED_ARRIVED</strong> dan
          status pelayaran otomatis ditandai selesai (COMPLETED) lalu
          tercatat di log audit.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            Petugas mengonfirmasi kepulangan kapal atas nama nakhoda.
            Estimasi untung bersih trip ini:{" "}
            <strong>{formatRupiah(action.voyage.estimatedNetProfit)}</strong>.
          </div>
          <label className="block text-xs font-bold text-slate-700">
            Realisasi Untung Bersih (Rp)
            <input
              type="number"
              min={0}
              step={5000}
              required
              value={actualProfitInput}
              onChange={(e) => setActualProfitInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
            />
          </label>
        </div>
      )}

      {action.type !== "checkin_trip" && (
        <label className="block text-xs font-bold text-slate-700">
          Catatan Verifikasi Petugas (opsional)
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              isSar
                ? "Contoh: Tidak ada respons radio VHF sejak 14:00 WIB, koordinasi Basarnas."
                : "Contoh: Kapal terpantau sandar di Dermaga 2, seluruh ABK selamat."
            }
            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
          />
        </label>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
        >
          {errorMessage}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
        <button
          type="button"
          autoFocus
          onClick={onClose}
          disabled={isSubmitting}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white transition disabled:opacity-60 ${
            isSar
              ? "bg-red-600 hover:bg-red-700"
              : "bg-navy-800 hover:bg-navy-900"
          }`}
        >
          {isSubmitting && (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          )}
          <span>
            {action.type === "verify_alert"
              ? "Ya, Verifikasi Sandar"
              : action.type === "escalate_sar"
                ? "Ya, Eskalasi SAR"
                : "Konfirmasi Sandar"}
          </span>
        </button>
      </div>
    </form>
  );
}
