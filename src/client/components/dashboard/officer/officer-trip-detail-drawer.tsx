"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Fish,
  Fuel,
  Loader2,
  MapPin,
  Package,
  Send,
  ShieldAlert,
  Ship,
  X,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import { fetchTripDetail, type TripDetailData } from "@/client/lib/trips-api";
import { formatWibDateTime, formatWibTime } from "./officer-formatters";

interface OfficerTripDetailDrawerProps {
  tripId: number | null;
  onClose: () => void;
}

export function OfficerTripDetailDrawer({
  tripId,
  onClose,
}: OfficerTripDetailDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [fetchState, setFetchState] = useState<{
    tripId: number | null;
    detail: TripDetailData | null;
    error: string | null;
  }>({ tripId: null, detail: null, error: null });

  const isLoading = tripId !== null && fetchState.tripId !== tripId;
  const detail = fetchState.tripId === tripId ? fetchState.detail : null;
  const error = fetchState.tripId === tripId ? fetchState.error : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (tripId !== null) {
      if (!dialog.open) {
        dialog.showModal();
      }
      let active = true;

      fetchTripDetail(tripId)
        .then((data) => {
          if (active) {
            setFetchState({ tripId, detail: data, error: null });
          }
        })
        .catch((err) => {
          if (active) {
            setFetchState({
              tripId,
              detail: null,
              error:
                err instanceof Error
                  ? err.message
                  : "Gagal memuat detail pelayaran.",
            });
          }
        });

      return () => {
        active = false;
      };
    }

    if (dialog.open) {
      dialog.close();
    }
  }, [tripId]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="trip-detail-drawer-title"
      onCancel={onClose}
      className="m-auto w-[min(96vw,44rem)] max-h-[88dvh] overscroll-contain overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl backdrop:bg-navy-950/60 backdrop:backdrop-blur-xs sm:p-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
            <Ship className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1
              id="trip-detail-drawer-title"
              className="text-base font-extrabold text-slate-900 sm:text-lg"
            >
              {detail ? `${detail.vesselName} (${detail.tripCode})` : "Detail Pelayaran"}
            </h1>
            <p className="text-xs text-slate-500">
              {detail
                ? `Nakhoda ${detail.captainName} · ${detail.departurePortName}`
                : "Memuat informasi pelayaran lengkap..."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup detail pelayaran"
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-xs font-bold text-slate-500">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>Memuat detail pelayaran...</span>
        </div>
      ) : error ? (
        <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-bold text-red-700">
          {error}
        </p>
      ) : detail ? (
        <div className="mt-4 space-y-4 text-xs">
          {/* Ringkasan jadwal & status */}
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
              <p className="text-[11px] font-semibold text-slate-500">Status</p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                {detail.status}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Durasi {detail.durationLabel} · {detail.distanceKm} km
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Zona &amp; Target Ikan
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900">
                {detail.targetZoneCode} — {detail.targetZoneName}
              </p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600">
                <Fish className="size-3 text-sky-600" aria-hidden="true" />
                {detail.targetFishes.join(", ") || "-"}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Jadwal Pelayaran
              </p>
              <p className="mt-0.5 flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                <Clock className="size-3 text-slate-400" aria-hidden="true" />
                {formatWibDateTime(detail.plannedDepartureAt)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                ETA: {formatWibDateTime(detail.estimatedReturnAt)}
              </p>
            </div>
          </div>

          {/* Finansial & logistik */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <p className="font-extrabold text-slate-900">Logistik Kapal</p>
              <div className="mt-2 flex flex-wrap gap-3 text-slate-600 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Fuel className="size-3.5 text-amber-600" aria-hidden="true" />
                  Solar: <strong>{detail.fuelLiters} L</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Package
                    className="size-3.5 text-sky-600"
                    aria-hidden="true"
                  />
                  Es: <strong>{detail.iceKg} kg</strong>
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <p className="font-extrabold text-slate-900">Estimasi &amp; Aktual</p>
              <div className="mt-2 space-y-0.5 tabular-nums">
                <p className="text-slate-600">
                  Est. Untung Bersih:{" "}
                  <strong className="text-slate-900">
                    {formatRupiah(detail.estimatedNetProfit)}
                  </strong>
                </p>
                {detail.actualProfit !== null && (
                  <p className="text-safe-700">
                    Aktual:{" "}
                    <strong>{formatRupiah(detail.actualProfit)}</strong>{" "}
                    {detail.checkedInByName
                      ? `(Check-in: ${detail.checkedInByName})`
                      : ""}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* GPS Terakhir */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
            <p className="font-extrabold text-slate-900">
              Riwayat GPS ({detail.gpsLogs.length})
            </p>
            {detail.gpsLogs.length === 0 ? (
              <p className="mt-1.5 text-slate-500">Belum ada log GPS tercatat.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {detail.gpsLogs.slice(0, 5).map((g) => (
                  <li
                    key={g.gpsLogId}
                    className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-1.5 tabular-nums"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <MapPin className="size-3 text-navy-600" aria-hidden="true" />
                      {g.latitude.toFixed(5)}, {g.longitude.toFixed(5)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">
                        {formatWibTime(g.recordedAt)}
                      </span>
                      <a
                        href={`https://maps.google.com/?q=${g.latitude.toFixed(6)},${g.longitude.toFixed(6)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-bold text-navy-700 hover:underline"
                      >
                        Peta
                        <ExternalLink className="size-2.5" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Checklist Bekal */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
            <p className="font-extrabold text-slate-900">
              Checklist Bekal (
              {detail.checklist.filter((c) => c.isChecked).length}/
              {detail.checklist.length})
            </p>
            {detail.checklist.length === 0 ? (
              <p className="mt-1.5 text-slate-500">Tidak ada item checklist.</p>
            ) : (
              <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                {detail.checklist.map((item) => (
                  <li
                    key={item.itemId}
                    className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5"
                  >
                    {item.isChecked ? (
                      <CheckCircle2
                        className="size-3.5 shrink-0 text-safe-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="size-3.5 shrink-0 text-slate-300"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        item.isChecked
                          ? "font-semibold text-slate-800"
                          : "text-slate-500"
                      }
                    >
                      {item.itemName}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Alerts & Telegram */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <p className="flex items-center gap-1.5 font-extrabold text-slate-900">
                <ShieldAlert className="size-3.5 text-red-600" aria-hidden="true" />
                Alert Watchdog ({detail.overdueAlerts.length})
              </p>
              {detail.overdueAlerts.length === 0 ? (
                <p className="mt-1.5 text-slate-500">Tidak ada alert.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {detail.overdueAlerts.map((a) => (
                    <li
                      key={a.alertId}
                      className="rounded-xl bg-red-50/60 px-2.5 py-1.5"
                    >
                      <p className="font-bold text-red-800">
                        {a.resolutionStatus} {a.isSimulated ? "(Simulasi)" : ""}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Ombak {a.waveHeightM} m · Angin {a.windSpeedKnots} kt ·{" "}
                        {formatWibDateTime(a.triggeredAt)}
                      </p>
                      {a.verificationNotes && (
                        <p className="mt-0.5 text-[11px] text-slate-700">
                          Catatan: {a.verificationNotes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
              <p className="flex items-center gap-1.5 font-extrabold text-slate-900">
                <Send className="size-3.5 text-sky-600" aria-hidden="true" />
                Log Telegram ({detail.telegramLogs.length})
              </p>
              {detail.telegramLogs.length === 0 ? (
                <p className="mt-1.5 text-slate-500">Belum ada notifikasi.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {detail.telegramLogs.map((t) => (
                    <li
                      key={t.notificationId}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5"
                    >
                      <span className="font-semibold text-slate-800">
                        {t.notificationType}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {t.deliveryStatus} · {formatWibTime(t.sentAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
