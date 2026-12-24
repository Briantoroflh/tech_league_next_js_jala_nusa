"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CloudOff,
  Loader2,
  LocateFixed,
  MapPin,
  Radio,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  fetchActiveHazards,
  postRespondHazard,
  type MyActiveHazardData,
} from "@/client/lib/hazard-alerts-api";
import {
  clearOfflineGpsQueue,
  enqueueOfflineGps,
  getOfflineGpsQueue,
  postTripGpsBatch,
  postTripGpsSingle,
} from "@/client/lib/watchdog-offline-gps";
import { useVesselSession } from "@/client/vessel-session-provider";
import { formatWibTime } from "./officer/officer-formatters";

const HAZARD_POLL_MS = 30_000;
const EMERGENCY_GPS_INTERVAL_MS = 90_000;

function readBrowserCoords(): Promise<{
  latitude: number;
  longitude: number;
} | null> {
  return new Promise((resolve) => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      resolve(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 6_000, maximumAge: 15_000 },
    );
  });
}

export function HazardEmergencyBanner() {
  const { activeRole } = useVesselSession();
  const isNelayan = activeRole === "NELAYAN";

  const [hazard, setHazard] = useState<MyActiveHazardData | null>(null);
  const [expanded, setExpanded] = useState(true);
  const [submitting, setSubmitting] = useState<"SAFE" | "SOS" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [gpsStatusText, setGpsStatusText] = useState<string | null>(null);
  const [offlineCount, setOfflineCount] = useState(0);

  const activeTripId = hazard?.tripId ?? null;
  const activeEventId = hazard?.event.hazardEventId ?? null;

  const refreshHazards = useCallback(async () => {
    if (!isNelayan) return;
    try {
      const data = await fetchActiveHazards();
      setHazard(data.myActiveHazard);
    } catch {
      // Abaikan sementara jika offline atau sesi belum siap
    }
  }, [isNelayan]);

  // Polling peringatan bencana setiap 30 detik
  useEffect(() => {
    if (!isNelayan) return;
    let active = true;

    fetchActiveHazards()
      .then((data) => {
        if (active) setHazard(data.myActiveHazard);
      })
      .catch(() => {});

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshHazards();
      }
    }, HAZARD_POLL_MS);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isNelayan, refreshHazards]);

  // Mode GPS Darurat offline-first saat bencana aktif
  const recordEmergencyGps = useCallback(async () => {
    if (!activeTripId) return;
    const coords =
      (await readBrowserCoords()) ??
      (hazard?.lastKnownGps
        ? {
            latitude: hazard.lastKnownGps.latitude,
            longitude: hazard.lastKnownGps.longitude,
          }
        : null);

    if (!coords) return;

    const nowIso = new Date().toISOString();
    if (!navigator.onLine) {
      const queued = enqueueOfflineGps(activeTripId, {
        latitude: coords.latitude,
        longitude: coords.longitude,
        recordedAt: nowIso,
      });
      setOfflineCount(queued.length);
      setGpsStatusText(
        `GPS darurat disimpan offline (${queued.length} titik menunggu sinyal).`,
      );
      return;
    }

    try {
      await postTripGpsSingle(activeTripId, {
        latitude: coords.latitude,
        longitude: coords.longitude,
        recordedAt: nowIso,
        zoneState: "ONLINE",
      });
      setGpsStatusText(
        `GPS darurat terkirim (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}) pukul ${formatWibTime(nowIso)}.`,
      );
    } catch {
      const queued = enqueueOfflineGps(activeTripId, {
        latitude: coords.latitude,
        longitude: coords.longitude,
        recordedAt: nowIso,
      });
      setOfflineCount(queued.length);
      setGpsStatusText(
        `Sinyal lemah: GPS darurat disimpan offline (${queued.length} titik).`,
      );
    }
  }, [activeTripId, hazard]);

  useEffect(() => {
    if (!isNelayan || !activeEventId || !activeTripId) return;

    const syncPendingOffline = async () => {
      const queue = getOfflineGpsQueue(activeTripId);
      setOfflineCount(queue.length);
      if (queue.length === 0 || !navigator.onLine) return;
      try {
        await postTripGpsBatch(activeTripId, queue);
        clearOfflineGpsQueue(activeTripId);
        setOfflineCount(0);
        setGpsStatusText(
          `${queue.length} titik GPS darurat offline berhasil disinkronkan ke Posko.`,
        );
      } catch {
        // Tetap simpan di antrean offline
      }
    };

    const gpsInterval = window.setInterval(() => {
      void recordEmergencyGps();
    }, EMERGENCY_GPS_INTERVAL_MS);

    const onOnline = () => {
      void syncPendingOffline();
    };
    window.addEventListener("online", onOnline);

    return () => {
      window.clearInterval(gpsInterval);
      window.removeEventListener("online", onOnline);
    };
  }, [isNelayan, activeEventId, activeTripId, recordEmergencyGps]);

  if (!isNelayan || !hazard) {
    return null;
  }

  const handleRespond = async (status: "SAFE" | "SOS") => {
    if (!hazard.tripId) {
      setStatusMessage(
        "Belum ada pelayaran aktif di server. Pastikan Anda sudah memulai pelayaran atau hubungi Posko Dermaga.",
      );
      return;
    }

    setSubmitting(status);
    setStatusMessage(null);
    try {
      const coords = await readBrowserCoords();
      const res = await postRespondHazard(hazard.event.hazardEventId, {
        tripId: hazard.tripId,
        responseStatus: status,
        ...(coords
          ? { latitude: coords.latitude, longitude: coords.longitude }
          : {}),
      });
      await refreshHazards();
      setStatusMessage(
        status === "SOS"
          ? `Sinyal SOS terkirim ke Posko & Telegram${res.gpsRecorded ? " bersama GPS terakhir Anda" : ""}. Tetap tenang, bantuan sedang dikoordinasikan.`
          : `Status 'Saya Aman' tercatat oleh Posko${res.gpsRecorded ? " beserta posisi GPS terakhir" : ""}.`,
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Gagal mengirim status. Periksa sinyal dan coba lagi.",
      );
    } finally {
      setSubmitting(null);
    }
  };

  const isCritical =
    hazard.event.severity === "AWAS" || hazard.event.hasTsunamiPotential;

  return (
    <section
      role="alert"
      aria-live="assertive"
      aria-label="Peringatan Darurat Bencana Laut"
      className={`mx-auto mt-3 w-full max-w-360 px-3.5 sm:px-6`}
    >
      <div
        className={`rounded-3xl border-2 p-4 shadow-lg sm:p-5 ${
          isCritical
            ? "border-red-500 bg-gradient-to-br from-red-700 via-red-600 to-rose-700 text-white shadow-red-900/20"
            : "border-amber-400 bg-gradient-to-br from-amber-600 to-orange-600 text-white shadow-amber-900/20"
        }`}
      >
        {/* Header darurat */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl bg-white/20">
              {isCritical ? (
                <ShieldAlert className="size-6" aria-hidden="true" />
              ) : (
                <AlertTriangle className="size-6" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider text-red-700">
                  {hazard.event.severity}
                </span>
                {hazard.event.hasTsunamiPotential && (
                  <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-extrabold">
                    POTENSI TSUNAMI
                  </span>
                )}
                {hazard.event.isSimulated && (
                  <span className="rounded-full bg-indigo-950/60 px-2.5 py-0.5 text-[10px] font-extrabold text-indigo-100">
                    SIMULASI DEMO
                  </span>
                )}
                {hazard.responseStatus === "SAFE" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                    <CheckCircle2 className="size-3" aria-hidden="true" />
                    SUDAH LAPOR: AMAN
                  </span>
                )}
                {hazard.responseStatus === "SOS" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300">
                    <Radio className="size-3 animate-pulse" aria-hidden="true" />
                    SOS TERKIRIM
                  </span>
                )}
              </div>

              <h2 className="mt-1.5 text-base font-extrabold leading-snug sm:text-lg">
                {hazard.event.title}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-white/90">
                {hazard.event.description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/25"
          >
            <span>{expanded ? "Ringkas" : "Buka Panduan Evakuasi"}</span>
            {expanded ? (
              <ChevronUp className="size-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {expanded && (
          <div className="mt-4 space-y-3">
            {/* Panduan Evakuasi Mandiri */}
            <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-inner">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-red-700 sm:text-base">
                  Arahan Evakuasi Mandiri: {hazard.guidance.title}
                </h3>
                {hazard.distanceKm !== null && (
                  <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-red-700 tabular-nums">
                    Jarak dari pusat: {hazard.distanceKm} km
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {hazard.guidance.summary}
              </p>

              <ol className="mt-2.5 space-y-1.5 text-xs font-semibold text-slate-800">
                {hazard.guidance.steps.map((step, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-red-100 text-[11px] font-extrabold text-red-700">
                      {index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>

              <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-[11px] font-medium text-slate-600">
                {hazard.guidance.disclaimer}
              </p>
            </div>

            {/* Tombol Saya Aman, SOS, dan Rekam GPS Darurat */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => void handleRespond("SAFE")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60 sm:text-sm"
                >
                  {submitting === "SAFE" ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="size-4" aria-hidden="true" />
                  )}
                  <span>Saya Aman</span>
                </button>

                <button
                  type="button"
                  disabled={submitting !== null}
                  onClick={() => void handleRespond("SOS")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-extrabold text-amber-300 shadow-sm ring-1 ring-amber-300/50 transition hover:bg-black disabled:opacity-60 sm:text-sm"
                >
                  {submitting === "SOS" ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Radio className="size-4" aria-hidden="true" />
                  )}
                  <span>SOS — Butuh Bantuan SAR</span>
                </button>

                {activeTripId && (
                  <button
                    type="button"
                    onClick={() => void recordEmergencyGps()}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/25"
                  >
                    <LocateFixed className="size-4" aria-hidden="true" />
                    <span>Catat GPS Terakhir</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/90">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden="true" />
                  Mode GPS Darurat aktif (tiap 90 dtk)
                </span>
                {offlineCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-black/30 px-2 py-0.5">
                    <CloudOff className="size-3" aria-hidden="true" />
                    {offlineCount} titik offline
                  </span>
                )}
              </div>
            </div>

            {(statusMessage || gpsStatusText) && (
              <div className="rounded-xl bg-black/25 px-3.5 py-2 text-xs font-semibold text-white">
                {statusMessage && <p>{statusMessage}</p>}
                {gpsStatusText && (
                  <p className="text-white/85">{gpsStatusText}</p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
