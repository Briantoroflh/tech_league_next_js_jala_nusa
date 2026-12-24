"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Send,
  ShieldAlert,
  ShieldCheck,
  Ship,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/client/lib/demo-data";
import type {
  OfficerCompletedTripAudit,
  OfficerFleetReadiness,
  OfficerResolvedAlert,
  OfficerTelegramLog,
} from "@/client/lib/officer-dashboard-api";
import { formatWibDateTime } from "./officer-formatters";

type TelegramTab = "ALL" | "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT";
type AuditTab = "alerts" | "trips";

interface OfficerDetailLogsPanelProps {
  telegramLogs: OfficerTelegramLog[];
  resolvedAlerts: OfficerResolvedAlert[];
  completedTrips: OfficerCompletedTripAudit[];
  fleetReadiness: OfficerFleetReadiness | null;
  onViewDetail: (tripId: number) => void;
}

const TELEGRAM_TYPE_LABEL: Record<
  OfficerTelegramLog["notificationType"],
  { label: string; dotClass: string }
> = {
  DEPARTURE: { label: "Berangkat", dotClass: "bg-sky-500" },
  ARRIVAL: { label: "Tiba / Sandar", dotClass: "bg-emerald-500" },
  OVERDUE_ALERT: { label: "Alert Overdue", dotClass: "bg-red-600" },
};

export function OfficerDetailLogsPanel({
  telegramLogs,
  resolvedAlerts,
  completedTrips,
  fleetReadiness,
  onViewDetail,
}: OfficerDetailLogsPanelProps) {
  const [telegramTab, setTelegramTab] = useState<TelegramTab>("ALL");
  const [auditTab, setAuditTab] = useState<AuditTab>("trips");

  const filteredTelegramLogs = useMemo(() => {
    if (telegramTab === "ALL") return telegramLogs;
    return telegramLogs.filter((l) => l.notificationType === telegramTab);
  }, [telegramLogs, telegramTab]);

  return (
    <section
      aria-label="Detail log Telegram, audit, dan kesiapan armada"
      className="space-y-4"
    >
      <div className="grid gap-5 xl:grid-cols-2">
        {/* Kiri: Log Telegram Posko */}
        <div className="flex flex-col rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                <Send className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Log Telegram Posko
                </h2>
                <p className="text-xs text-slate-500">
                  Riwayat pengiriman notifikasi lintas armada
                </p>
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter tipe notifikasi Telegram"
            className="mt-3 flex flex-wrap gap-1.5"
          >
            {(
              [
                { key: "ALL", label: "Semua" },
                { key: "OVERDUE_ALERT", label: "Overdue" },
                { key: "DEPARTURE", label: "Berangkat" },
                { key: "ARRIVAL", label: "Tiba" },
              ] as const
            ).map((tab) => {
              const active = telegramTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTelegramTab(tab.key)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-navy-800 text-white"
                      : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-3 max-h-80 flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredTelegramLogs.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-semibold text-slate-500">
                Belum ada log notifikasi Telegram untuk kategori ini.
              </p>
            ) : (
              filteredTelegramLogs.map((log) => {
                const meta = TELEGRAM_TYPE_LABEL[log.notificationType];
                const sent = log.deliveryStatus === "SENT";
                return (
                  <article
                    key={log.notificationId}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${meta.dotClass}`}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-slate-900">
                          {meta.label} · {log.vesselName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {log.captainName} · {log.tripCode} ·{" "}
                          <span className="tabular-nums">
                            {formatWibDateTime(log.sentAt)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        sent
                          ? "bg-safe-50 text-safe-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {sent ? (
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-3" aria-hidden="true" />
                      )}
                      {log.deliveryStatus}
                    </span>
                  </article>
                );
              })
            )}
          </div>
        </div>

        {/* Kanan: Audit Resolusi Alert & Trip Selesai */}
        <div className="flex flex-col rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
                <ClipboardCheck className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Audit Resolusi &amp; Pelayaran
                </h2>
                <p className="text-xs text-slate-500">
                  Rekam jejak verifikasi posko, officer override, dan selisih
                  profit
                </p>
              </div>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Tab riwayat audit"
            className="mt-3 flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={auditTab === "trips"}
              onClick={() => setAuditTab("trips")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                auditTab === "trips"
                  ? "bg-navy-800 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Audit Trip Selesai ({completedTrips.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={auditTab === "alerts"}
              onClick={() => setAuditTab("alerts")}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                auditTab === "alerts"
                  ? "bg-navy-800 text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              Resolusi Alert ({resolvedAlerts.length})
            </button>
          </div>

          <div className="mt-3 max-h-80 flex-1 space-y-2 overflow-y-auto pr-1">
            {auditTab === "trips" ? (
              completedTrips.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-semibold text-slate-500">
                  Belum ada catatan audit pelayaran selesai.
                </p>
              ) : (
                completedTrips.map((item) => {
                  const deltaPositive = item.profitDelta >= 0;
                  return (
                    <article
                      key={item.tripId}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-slate-900">
                            {item.vesselName}
                          </span>
                          <span className="text-slate-500">
                            {item.tripCode}
                          </span>
                          {item.isOfficerOverride && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                              Officer Override
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onViewDetail(item.tripId)}
                          className="text-[11px] font-bold text-navy-700 hover:underline"
                        >
                          Detail
                        </button>
                      </div>

                      <p className="mt-1 text-[11px] text-slate-600">
                        Check-in oleh <strong>{item.checkedInByName}</strong> ·{" "}
                        {formatWibDateTime(item.actualReturnAt)}
                      </p>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums">
                        <span className="text-slate-600">
                          Est. {formatRupiah(item.estimatedNetProfit)}
                        </span>
                        <span className="font-bold text-slate-900">
                          Aktual {formatRupiah(item.actualProfit)}
                        </span>
                        <span
                          className={`font-extrabold ${
                            deltaPositive ? "text-safe-700" : "text-red-700"
                          }`}
                        >
                          ({deltaPositive ? "+" : ""}
                          {formatRupiah(item.profitDelta)})
                        </span>
                      </div>
                    </article>
                  );
                })
              )
            ) : resolvedAlerts.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center text-xs font-semibold text-slate-500">
                Belum ada riwayat resolusi alert watchdog.
              </p>
            ) : (
              resolvedAlerts.map((item) => {
                const isVerified =
                  item.resolutionStatus === "VERIFIED_ARRIVED";
                return (
                  <article
                    key={item.alertId}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-extrabold text-slate-900">
                          {item.vesselName}
                        </span>
                        <span className="text-slate-500">{item.tripCode}</span>
                        {item.isSimulated && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                            Simulasi
                          </span>
                        )}
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                          isVerified
                            ? "bg-safe-50 text-safe-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {isVerified ? (
                          <ShieldCheck className="size-3" aria-hidden="true" />
                        ) : (
                          <ShieldAlert className="size-3" aria-hidden="true" />
                        )}
                        {item.resolutionStatus}
                      </span>
                    </div>

                    <p className="mt-1 text-[11px] text-slate-600">
                      Oleh{" "}
                      <strong>{item.verifiedByName ?? "Petugas Posko"}</strong>{" "}
                      · {formatWibDateTime(item.verifiedAt ?? item.triggeredAt)}
                    </p>
                    {item.verificationNotes && (
                      <p className="mt-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-slate-700 ring-1 ring-slate-200/80">
                        {item.verificationNotes}
                      </p>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Ringkasan Kesiapan Armada */}
      <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:flex-row sm:items-center sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-navy-50 text-navy-700">
            <Ship className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Ringkasan Kesiapan Armada
            </h3>
            <p className="mt-0.5 text-xs font-medium text-slate-600 tabular-nums">
              <strong>{fleetReadiness?.totalVessels ?? 0} kapal</strong>{" "}
              terdaftar ·{" "}
              <span className="font-bold text-navy-700">
                {fleetReadiness?.vesselsAtSea ?? 0} di laut
              </span>{" "}
              ·{" "}
              <span className="font-bold text-safe-700">
                {fleetReadiness?.vesselsDocked ?? 0} bersandar di dermaga
              </span>
            </p>
          </div>
        </div>

        <Link
          href="/profil-kapal"
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-navy-800"
        >
          <span>Kelola di Pengelolaan Kapal</span>
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
