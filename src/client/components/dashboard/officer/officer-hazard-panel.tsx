"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  MapPin,
  Radar,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Waves,
  WifiOff,
} from "lucide-react";
import {
  fetchActiveHazards,
  patchResolveHazard,
  postRespondHazard,
  postScanHazards,
  postSimulateHazard,
  type HazardEventData,
  type HazardExposureData,
} from "@/client/lib/hazard-alerts-api";
import { formatWibDateTime, formatWibTime } from "./officer-formatters";

interface OfficerHazardPanelProps {
  onViewTripDetail: (tripId: number) => void;
  onNotify: (tone: "success" | "error", text: string) => void;
}

const GUIDANCE_BADGE: Record<
  HazardExposureData["guidanceCode"],
  { label: string; className: string }
> = {
  MOVE_TO_DEEP_SEA: {
    label: "Arahan: Tetap di Laut Dalam",
    className: "bg-sky-50 text-sky-800 border-sky-200",
  },
  EVACUATE_HIGH_GROUND: {
    label: "Arahan: Evakuasi Dataran Tinggi",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  SEEK_SAFE_WATERS: {
    label: "Arahan: Menuju Perairan Terlindung",
    className: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
};

export function OfficerHazardPanel({
  onViewTripDetail,
  onNotify,
}: OfficerHazardPanelProps) {
  const [activeEvents, setActiveEvents] = useState<HazardEventData[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [simulatingType, setSimulatingType] = useState<
    "TSUNAMI_EARTHQUAKE" | "EXTREME_WAVE" | null
  >(null);
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const [markingSafeKey, setMarkingSafeKey] = useState<string | null>(null);

  const loadHazards = useCallback(async () => {
    try {
      const data = await fetchActiveHazards();
      setActiveEvents(data.activeEvents);
    } catch {
      // Abaikan jika gagal memuat sementara
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchActiveHazards()
      .then((data) => {
        if (active) setActiveEvents(data.activeEvents);
      })
      .catch(() => {});

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadHazards();
      }
    }, 30_000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [loadHazards]);

  const handleScan = async () => {
    setIsScanning(true);
    try {
      const res = await postScanHazards();
      await loadHazards();
      if (res.createdEventsCount > 0) {
        onNotify(
          "error",
          `Terdeteksi ${res.createdEventsCount} peringatan bencana laut baru! ${res.bmkgMessage}`,
        );
      } else {
        onNotify(
          "success",
          `Pemindaian selesai: ${res.bmkgMessage} Zona gelombang ekstrem: ${res.extremeWaveZonesFound}.`,
        );
      }
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error
          ? err.message
          : "Gagal memindai data BMKG & cuaca laut.",
      );
    } finally {
      setIsScanning(false);
    }
  };

  const handleSimulate = async (
    hazardType: "TSUNAMI_EARTHQUAKE" | "EXTREME_WAVE",
  ) => {
    setSimulatingType(hazardType);
    try {
      const created = await postSimulateHazard({ hazardType });
      await loadHazards();
      onNotify(
        "error",
        `${created.title} aktif untuk ${created.counts.totalAffected} kapal berlayar. Notifikasi Telegram Posko dikirim.`,
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Gagal memicu simulasi bencana.",
      );
    } finally {
      setSimulatingType(null);
    }
  };

  const handleResolve = async (hazardEventId: number) => {
    setResolvingId(hazardEventId);
    try {
      await patchResolveHazard(hazardEventId);
      await loadHazards();
      onNotify("success", "Status peringatan bencana telah dicabut (RESOLVED).");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error
          ? err.message
          : "Gagal mencabut status peringatan bencana.",
      );
    } finally {
      setResolvingId(null);
    }
  };

  const handleOfficerMarkSafe = async (
    hazardEventId: number,
    tripId: number,
  ) => {
    const key = `${hazardEventId}-${tripId}`;
    setMarkingSafeKey(key);
    try {
      await postRespondHazard(hazardEventId, {
        tripId,
        responseStatus: "SAFE",
        notes: "Diverifikasi aman oleh Petugas Dermaga via radio/posko.",
      });
      await loadHazards();
      onNotify("success", "Status kapal diperbarui menjadi SAYA AMAN.");
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Gagal memperbarui status kapal.",
      );
    } finally {
      setMarkingSafeKey(null);
    }
  };

  return (
    <section
      aria-label="Sistem Peringatan Dini Bencana Laut"
      className={`rounded-3xl border p-4 shadow-sm sm:p-5 ${
        activeEvents.length > 0
          ? "border-red-300 bg-red-50/60 shadow-red-900/10"
          : "border-slate-200/90 bg-white shadow-slate-900/5"
      }`}
    >
      {/* Header kontrol */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2.5">
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-xl ${
              activeEvents.length > 0
                ? "bg-red-600 text-white"
                : "bg-sky-50 text-sky-700"
            }`}
          >
            {activeEvents.length > 0 ? (
              <ShieldAlert className="size-5" aria-hidden="true" />
            ) : (
              <Waves className="size-5" aria-hidden="true" />
            )}
          </span>
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
              Peringatan Dini Gempa, Tsunami &amp; Gelombang Ekstrem
              {activeEvents.length > 0 && (
                <span className="ml-2 inline-flex rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-extrabold text-white">
                  {activeEvents.length} AKTIF
                </span>
              )}
            </h2>
            <p className="text-xs text-slate-600">
              {activeEvents.length > 0
                ? "Pantau respons 'Saya Aman' / 'SOS' dan GPS terakhir kapal terdampak."
                : "Terhubung ke feed BMKG & cuaca gelombang laut (≥2,5 m). Tidak ada bencana aktif."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleScan()}
            disabled={isScanning}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            {isScanning ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Radar className="size-3.5 text-navy-700" aria-hidden="true" />
            )}
            <span>Cek BMKG &amp; Ombak</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSimulate("TSUNAMI_EARTHQUAKE")}
            disabled={simulatingType !== null}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-red-700 disabled:opacity-60"
          >
            {simulatingType === "TSUNAMI_EARTHQUAKE" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-3.5" aria-hidden="true" />
            )}
            <span>Simulasi Tsunami</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSimulate("EXTREME_WAVE")}
            disabled={simulatingType !== null}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
          >
            {simulatingType === "EXTREME_WAVE" ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Waves className="size-3.5" aria-hidden="true" />
            )}
            <span>Simulasi Gelombang Ekstrem</span>
          </button>
        </div>
      </div>

      {/* Daftar bencana aktif */}
      {activeEvents.length > 0 && (
        <div className="mt-4 space-y-4">
          {activeEvents.map((ev) => (
            <div
              key={ev.hazardEventId}
              className="rounded-2xl border-2 border-red-300 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-red-600 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      {ev.severity}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                      Sumber: {ev.source}
                    </span>
                    {ev.isSimulated && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-700">
                        Simulasi
                      </span>
                    )}
                    {ev.telegramDeliveryStatus && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          ev.telegramDeliveryStatus === "SENT"
                            ? "bg-safe-50 text-safe-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        Telegram: {ev.telegramDeliveryStatus}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                    {ev.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {ev.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500 tabular-nums">
                    <span>Waktu: {formatWibDateTime(ev.occurredAt)}</span>
                    <span>Radius bahaya: {ev.radiusKm} km</span>
                    <a
                      href={ev.epicenterMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-bold text-navy-700 hover:underline"
                    >
                      <MapPin className="size-3" aria-hidden="true" />
                      Pusat ({ev.epicenterLat.toFixed(2)},{" "}
                      {ev.epicenterLng.toFixed(2)})
                      <ExternalLink className="size-2.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={resolvingId === ev.hazardEventId}
                  onClick={() => void handleResolve(ev.hazardEventId)}
                  className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-navy-800 px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-navy-900 disabled:opacity-60"
                >
                  {resolvingId === ev.hazardEventId ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  )}
                  <span>Cabut Peringatan (Aman)</span>
                </button>
              </div>

              {/* Ringkasan status kapal terdampak */}
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 px-3 py-2">
                  <p className="text-[10px] font-bold text-slate-500">
                    Total Terdampak
                  </p>
                  <p className="text-lg font-extrabold text-slate-900 tabular-nums">
                    {ev.counts.totalAffected}
                  </p>
                </div>
                <div className="rounded-xl bg-red-50 px-3 py-2">
                  <p className="text-[10px] font-bold text-red-700">
                    Butuh SAR (SOS)
                  </p>
                  <p className="text-lg font-extrabold text-red-700 tabular-nums">
                    {ev.counts.sosCount}
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 px-3 py-2">
                  <p className="text-[10px] font-bold text-amber-800">
                    Belum Lapor
                  </p>
                  <p className="text-lg font-extrabold text-amber-800 tabular-nums">
                    {ev.counts.pendingCount}
                  </p>
                </div>
                <div className="rounded-xl bg-safe-50 px-3 py-2">
                  <p className="text-[10px] font-bold text-safe-700">
                    Sudah Aman
                  </p>
                  <p className="text-lg font-extrabold text-safe-700 tabular-nums">
                    {ev.counts.safeCount}
                  </p>
                </div>
              </div>

              {/* Daftar kapal terdampak */}
              {ev.exposures.length === 0 ? (
                <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-600">
                  Tidak ada kapal yang sedang berlayar di dalam radius bahaya
                  saat ini.
                </p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {ev.exposures.map((exp) => {
                    const guidanceBadge = GUIDANCE_BADGE[exp.guidanceCode];
                    const key = `${ev.hazardEventId}-${exp.tripId}`;
                    return (
                      <li
                        key={exp.tripId}
                        className={`flex flex-col justify-between gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center ${
                          exp.responseStatus === "SOS"
                            ? "border-red-400 bg-red-50/80"
                            : exp.responseStatus === "SAFE"
                              ? "border-emerald-200 bg-safe-50/50"
                              : "border-amber-200 bg-amber-50/40"
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-slate-900 sm:text-sm">
                              {exp.vesselName}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-600">
                              · {exp.captainName} ({exp.tripCode})
                            </span>
                            {exp.responseStatus === "SOS" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                <Radio
                                  className="size-2.5 animate-pulse"
                                  aria-hidden="true"
                                />
                                SOS DARURAT
                              </span>
                            ) : exp.responseStatus === "SAFE" ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-safe-700 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                <CheckCircle2
                                  className="size-2.5"
                                  aria-hidden="true"
                                />
                                SAYA AMAN
                              </span>
                            ) : (
                              <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                                BELUM LAPOR
                              </span>
                            )}
                            {exp.isSignalLost && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                                <WifiOff
                                  className="size-2.5"
                                  aria-hidden="true"
                                />
                                Hilang Kontak
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-600">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${guidanceBadge.className}`}
                            >
                              {guidanceBadge.label}
                            </span>
                            <span className="tabular-nums">
                              Jarak pusat: <strong>{exp.distanceKm} km</strong>
                            </span>
                            {exp.lastKnownGps ? (
                              <a
                                href={exp.lastKnownGps.googleMapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-bold text-navy-700 hover:underline tabular-nums"
                              >
                                <MapPin
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                GPS Terakhir:{" "}
                                {exp.lastKnownGps.latitude.toFixed(4)},{" "}
                                {exp.lastKnownGps.longitude.toFixed(4)} (
                                {formatWibTime(exp.lastKnownGps.recordedAt)})
                                <ExternalLink
                                  className="size-2.5"
                                  aria-hidden="true"
                                />
                              </a>
                            ) : (
                              <span className="text-red-700 font-semibold">
                                Belum ada GPS tercatat ({exp.targetZoneCode})
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 sm:shrink-0">
                          {exp.responseStatus !== "SAFE" && (
                            <button
                              type="button"
                              disabled={markingSafeKey === key}
                              onClick={() =>
                                void handleOfficerMarkSafe(
                                  ev.hazardEventId,
                                  exp.tripId,
                                )
                              }
                              className="inline-flex min-h-8 items-center gap-1 rounded-lg bg-safe-700 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                            >
                              {markingSafeKey === key ? (
                                <Loader2
                                  className="size-3 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ShieldCheck
                                  className="size-3"
                                  aria-hidden="true"
                                />
                              )}
                              <span>Tandai Aman</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewTripDetail(exp.tripId)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-50"
                          >
                            <Eye className="size-3" aria-hidden="true" />
                            <span>Detail</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
