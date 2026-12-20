"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Radio,
  Send,
  ShieldAlert,
  ShieldCheck,
  Ship,
  TrendingUp,
} from "lucide-react";
import { formatRupiah, formatWave } from "@/client/lib/demo-data";
import {
  completeTripAndLearn,
  resetDemoTrip,
  triggerOverdueWatchdog,
  useJalaNusaState,
} from "@/client/lib/jalanusa-store";
import type { ZoneSummaryItem } from "./dashboard-stats";
import WeatherMapCard from "./weather-map-card";

interface AdminPoskoDashboardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: "A" | "B" | "C";
  onSelectZone: (id: "A" | "B" | "C") => void;
  stormMode: boolean;
}

export default function AdminPoskoDashboard({
  evaluations,
  activeZoneId,
  onSelectZone,
  stormMode,
}: AdminPoskoDashboardProps) {
  const state = useJalaNusaState();
  const trip = state.activeTrip;
  const isAlarm = trip?.status === "OVERDUE_ALARM";

  const fleetRows = [
    {
      name: state.vessel.vesselName,
      captain: state.vessel.captainName,
      zone: trip ? `${trip.zoneCode} — ${trip.zoneName}` : "Dermaga Pelabuhanratu",
      schedule: trip ? `${trip.departureTime} – ${trip.returnEta}` : "Sudah bersandar",
      status: isAlarm ? ("overdue" as const) : trip ? ("sailing" as const) : ("docked" as const),
      profit: trip ? trip.estimatedNetProfit : state.history[0]?.actualProfit ?? 695_000,
      coords: trip
        ? `${trip.lastKnownGps.lat.toFixed(4)}, ${trip.lastKnownGps.lng.toFixed(4)}`
        : "-6.9880, 106.5440",
    },
    {
      name: "KM Samudra 05",
      captain: "Pak Hendra Wijaya",
      zone: "Zona A — Pesisir Selatan",
      schedule: "04:45 – 11:30 WIB",
      status: "docked" as const,
      profit: 540_000,
      coords: "-6.9880, 106.5440",
    },
    {
      name: "KM Nusantara 01",
      captain: "Pak Rahmat Hidayat",
      zone: "Zona B — Teluk Timur",
      schedule: "05:00 – 13:00 WIB",
      status: "sailing" as const,
      profit: 620_000,
      coords: "-7.0920, 106.3650",
    },
  ];

  const sailingCount = fleetRows.filter((f) => f.status === "sailing").length;
  const dockedCount = fleetRows.filter((f) => f.status === "docked").length;
  const overdueCount = fleetRows.filter((f) => f.status === "overdue").length;
  const totalProfit = fleetRows.reduce((sum, f) => sum + f.profit, 0);

  return (
    <div className="space-y-5">
      {/* Kartu Ringkasan Armada */}
      <section
        aria-label="Ringkasan armada posko"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <Ship className="size-4 text-navy-700" aria-hidden />
            <span>Sedang Melaut</span>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900 tabular-nums">
            {sailingCount} kapal
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            Terpantau posko
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200/80 bg-safe-50/70 p-4 shadow-sm shadow-slate-900/5">
          <div className="flex items-center gap-2 text-xs font-bold text-safe-700">
            <CheckCircle2 className="size-4" aria-hidden />
            <span>Sandar Aman</span>
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-safe-700 tabular-nums">
            {dockedCount} kapal
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-800">
            Sudah lapor pulang
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm shadow-slate-900/5 ${
            overdueCount > 0
              ? "border-danger-500/40 bg-danger-50"
              : "border-slate-200/90 bg-white"
          }`}
        >
          <div
            className={`flex items-center gap-2 text-xs font-bold ${
              overdueCount > 0 ? "text-danger-500" : "text-slate-500"
            }`}
          >
            <AlertTriangle className="size-4" aria-hidden />
            <span>Telat Pulang</span>
          </div>
          <p
            className={`mt-1.5 text-2xl font-extrabold tabular-nums ${
              overdueCount > 0 ? "text-danger-500" : "text-slate-900"
            }`}
          >
            {overdueCount} kapal
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            {overdueCount > 0 ? "Perlu cek segera" : "Semua sesuai jadwal"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
            <TrendingUp className="size-4 text-safe-700" aria-hidden />
            <span>Total Untung Armada</span>
          </div>
          <p className="mt-1.5 truncate text-xl font-extrabold text-safe-700 tabular-nums sm:text-2xl">
            {formatRupiah(totalProfit)}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-slate-500">
            Perkiraan hari ini
          </p>
        </div>
      </section>

      {/* Daftar Pantauan Armada */}
      <section
        aria-labelledby="fleet-monitor-title"
        className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="fleet-monitor-title"
              className="flex items-center gap-2 text-lg font-extrabold text-slate-900"
            >
              <Radio className="size-4.5 text-safe-700" aria-hidden />
              Pantauan Kapal {state.vessel.homePort}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Konfirmasi kepulangan kapal atau cek posisi terakhir dari Posko Dermaga.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {trip && !isAlarm && (
              <button
                type="button"
                onClick={triggerOverdueWatchdog}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-danger-50 px-3 py-2 text-xs font-bold text-danger-500 transition hover:bg-red-100"
              >
                <ShieldAlert className="size-3.5" aria-hidden />
                Coba Simulasi Telat
              </button>
            )}
            {!trip && (
              <button
                type="button"
                onClick={resetDemoTrip}
                className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-100"
              >
                <Anchor className="size-3.5" aria-hidden />
                Muat Ulang Trip Aktif
              </button>
            )}
            <Link
              href="/pelayaran"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-navy-800"
            >
              <span>Buka Detail Pelayaran</span>
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </div>
        </div>

        <ul className="mt-4 space-y-3">
          {fleetRows.map((boat, idx) => {
            const isPrimary = idx === 0;
            return (
              <li
                key={boat.name}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                  boat.status === "overdue"
                    ? "border-danger-500/50 bg-danger-50/60"
                    : "border-slate-200/80 bg-slate-50/60"
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      {boat.name}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        boat.status === "overdue"
                          ? "bg-danger-500 text-white"
                          : boat.status === "sailing"
                            ? "bg-navy-50 text-navy-800"
                            : "bg-safe-50 text-safe-700"
                      }`}
                    >
                      {boat.status === "overdue"
                        ? "Telat Pulang"
                        : boat.status === "sailing"
                          ? "Sedang Melaut"
                          : "Sandar Aman"}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600">
                    Nakhoda: <strong>{boat.captain}</strong> · {boat.zone}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" aria-hidden />
                      {boat.schedule}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3" aria-hidden />
                      {boat.coords}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {isPrimary && trip ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          completeTripAndLearn(
                            trip.estimatedNetProfit,
                            "Petugas Dermaga",
                          )
                        }
                        className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-safe-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-emerald-800 sm:flex-none"
                      >
                        <ShieldCheck className="size-4" aria-hidden />
                        Konfirmasi Sudah Sandar
                      </button>
                      <a
                        href={`https://maps.google.com/?q=${boat.coords.replace(" ", "")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                      >
                        <MapPin className="size-3.5" aria-hidden />
                        Peta
                      </a>
                    </>
                  ) : (
                    <span className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-extrabold text-safe-700 tabular-nums">
                      {formatRupiah(boat.profit)}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Peta Zona + Log Telegram Posko */}
      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,1fr)] xl:items-stretch">
        <WeatherMapCard
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          onSelectZone={onSelectZone}
          stormMode={stormMode}
        />

        <div className="flex flex-col rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
              <Send className="size-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Laporan Masuk Telegram Posko
              </h2>
              <p className="text-xs text-slate-500">
                Pesan otomatis dari kapal ke {state.vessel.homePort}
              </p>
            </div>
          </div>

          <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto">
            {state.telegramLogs.slice(0, 4).map((log) => (
              <article
                key={log.id}
                className={`rounded-2xl border p-3.5 text-xs ${
                  log.type === "DARURAT"
                    ? "border-red-200 bg-danger-50/70"
                    : log.type === "PULANG"
                      ? "border-emerald-200 bg-safe-50/60"
                      : "border-slate-200/80 bg-[#f6f9fe]"
                }`}
              >
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-900">{log.title}</span>
                  <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold tabular-nums text-slate-500">
                    {log.timestamp}
                  </span>
                </div>
                <p className="leading-relaxed text-slate-700">
                  {log.lines[0]} {log.lines[1] ?? ""}
                </p>
              </article>
            ))}
          </div>

          {trip && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
              Cuaca {trip.zoneCode}: ombak {formatWave(trip.waveM)} · angin {trip.windKnot} knot.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
