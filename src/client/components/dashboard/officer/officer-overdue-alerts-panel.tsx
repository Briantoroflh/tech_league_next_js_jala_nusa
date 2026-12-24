"use client";

import {
  AlertTriangle,
  Clock,
  ExternalLink,
  Eye,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Waves,
  Wind,
} from "lucide-react";
import type { OfficerOverdueAlert } from "@/client/lib/officer-dashboard-api";
import {
  formatOverdueDuration,
  formatWibTime,
  getSafetyStatusMeta,
} from "./officer-formatters";

interface OfficerOverdueAlertsPanelProps {
  alerts: OfficerOverdueAlert[];
  isLoading: boolean;
  onVerifyArrived: (alert: OfficerOverdueAlert) => void;
  onEscalateSar: (alert: OfficerOverdueAlert) => void;
  onViewDetail: (tripId: number) => void;
}

export function OfficerOverdueAlertsPanel({
  alerts,
  isLoading,
  onVerifyArrived,
  onEscalateSar,
  onViewDetail,
}: OfficerOverdueAlertsPanelProps) {
  return (
    <section
      id="officer-overdue-alerts"
      aria-labelledby="overdue-alerts-heading"
      className={`rounded-3xl border p-4 shadow-sm shadow-slate-900/5 sm:p-6 ${
        alerts.length > 0
          ? "border-red-200 bg-white"
          : "border-slate-200/90 bg-white"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-xl ${
              alerts.length > 0
                ? "bg-red-100 text-red-700"
                : "bg-safe-50 text-safe-700"
            }`}
          >
            {alerts.length > 0 ? (
              <AlertTriangle className="size-4.5" aria-hidden="true" />
            ) : (
              <ShieldCheck className="size-4.5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h2
              id="overdue-alerts-heading"
              className="text-base font-extrabold text-slate-900 sm:text-lg"
            >
              Prioritas Alert Overdue
              {alerts.length > 0 && (
                <span className="ml-2 inline-flex items-center rounded-full bg-red-600 px-2.5 py-0.5 text-xs font-extrabold text-white tabular-nums">
                  {alerts.length}
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-500">
              Diurutkan dari keterlambatan paling lama. Verifikasi sandar atau
              eskalasi SAR langsung dari sini.
            </p>
          </div>
        </div>
      </div>

      {isLoading && alerts.length === 0 ? (
        <div className="mt-4 h-32 animate-pulse rounded-2xl bg-slate-100" />
      ) : alerts.length === 0 ? (
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-safe-50/70 px-4 py-4 text-sm font-bold text-safe-700">
          <ShieldCheck className="size-5 shrink-0" aria-hidden="true" />
          <span>Semua nelayan berada dalam estimasi jadwal pelayaran.</span>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {alerts.map((alert) => {
            const safetyMeta = getSafetyStatusMeta(alert.weather.safetyStatus);
            const isEscalated = alert.resolutionStatus === "ESCALATED_SAR";

            return (
              <li
                key={alert.alertId}
                className={`rounded-2xl border-2 p-4 transition ${
                  isEscalated
                    ? "border-red-500 bg-red-50/60"
                    : "border-red-200 bg-red-50/30"
                }`}
              >
                {/* Baris atas: Identitas kapal + status badge */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">
                        {alert.vesselName}
                      </h3>
                      <span className="text-xs font-bold text-slate-600">
                        · {alert.captainName}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
                        {alert.tripCode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate-600">
                      {alert.targetZoneCode} — {alert.targetZoneName} · Berangkat
                      dari <strong>{alert.departurePortName}</strong> (
                      {formatWibTime(alert.plannedDepartureAt)})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                        isEscalated
                          ? "bg-red-700 text-white"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      <ShieldAlert className="size-3" aria-hidden="true" />
                      {isEscalated ? "ESCALATED_SAR" : "OPEN"}
                    </span>
                    {alert.isSimulated && (
                      <span className="inline-flex rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700">
                        Simulasi
                      </span>
                    )}
                  </div>
                </div>

                {/* Grid metrik darurat */}
                <div className="mt-3 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200/80 bg-white p-3 lg:grid-cols-4">
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      ETA &amp; Keterlambatan
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-red-700 tabular-nums">
                      {formatOverdueDuration(alert.overdueMinutes)}
                    </p>
                    <p className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      <Clock className="size-3" aria-hidden="true" />
                      ETA {formatWibTime(alert.estimatedReturnAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Gelombang Saat Dipicu
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-extrabold text-slate-900 tabular-nums">
                      <Waves
                        className="size-3.5 text-sky-600"
                        aria-hidden="true"
                      />
                      {alert.weather.waveHeightM.toFixed(1)} m
                    </p>
                    <span
                      className={`mt-0.5 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold ${safetyMeta.badgeClass}`}
                    >
                      {safetyMeta.label}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      Kecepatan Angin
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm font-extrabold text-slate-900 tabular-nums">
                      <Wind
                        className="size-3.5 text-slate-500"
                        aria-hidden="true"
                      />
                      {alert.weather.windSpeedKnots.toFixed(1)} knot
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      Dipicu {formatWibTime(alert.triggeredAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-slate-500">
                      GPS Terakhir
                    </p>
                    {alert.lastKnownGps ? (
                      <>
                        <p className="mt-0.5 text-xs font-bold text-slate-800 tabular-nums">
                          {alert.lastKnownGps.latitude.toFixed(4)},{" "}
                          {alert.lastKnownGps.longitude.toFixed(4)}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="text-slate-500 tabular-nums">
                            {formatWibTime(alert.lastKnownGps.recordedAt)}
                          </span>
                          <a
                            href={alert.lastKnownGps.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 font-bold text-navy-700 hover:underline"
                          >
                            <MapPin className="size-3" aria-hidden="true" />
                            Buka Peta
                            <ExternalLink
                              className="size-2.5"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </>
                    ) : (
                      <p className="mt-0.5 text-xs font-semibold text-slate-500">
                        Belum ada log GPS
                      </p>
                    )}
                  </div>
                </div>

                {alert.verificationNotes && (
                  <p className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                    <strong>Catatan Petugas:</strong> {alert.verificationNotes}
                  </p>
                )}

                {/* Tombol aksi */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onVerifyArrived(alert)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-800 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-navy-900"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    <span>Verifikasi Sudah Sandar</span>
                  </button>

                  {!isEscalated ? (
                    <button
                      type="button"
                      onClick={() => onEscalateSar(alert)}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-red-700"
                    >
                      <ShieldAlert className="size-4" aria-hidden="true" />
                      <span>Eskalasi SAR</span>
                    </button>
                  ) : (
                    <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-red-300 bg-red-100/80 px-3.5 py-2 text-xs font-extrabold text-red-800">
                      <ShieldAlert className="size-4" aria-hidden="true" />
                      Dalam Penanganan SAR
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => onViewDetail(alert.tripId)}
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Eye className="size-3.5" aria-hidden="true" />
                    <span>Lihat Detail</span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
