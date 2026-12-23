"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  CloudOff,
  ExternalLink,
  History,
  LocateFixed,
  MapPin,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { formatRupiah, formatWave } from "@/client/lib/demo-data";
import {
  completeTripAndLearn,
  recordLastKnownGps,
  resetDemoTrip,
  toggleChecklistItem,
  triggerOverdueWatchdog,
  useJalaNusaState,
} from "@/client/lib/jalanusa-store";
import { LiveAgentTrace, type TraceStepItem } from "@/client/components/live-agent-trace";
import { useChecklist } from "@/client/checklist-provider";
import {
  postTripCheckin,
  type CheckinTripResponse,
} from "@/client/lib/trips-api";
import {
  clearOfflineGpsQueue,
  enqueueOfflineGps,
  getOfflineGpsQueue,
  patchResolveWatchdogAlert,
  postTriggerOverdueWatchdog,
  postTripGpsBatch,
  postTripGpsSingle,
  type ClientGpsSignalState,
} from "@/client/lib/watchdog-offline-gps";
import { useVesselSession } from "@/client/vessel-session-provider";

const CATEGORY_LABEL = {
  ALAT_TANGKAP: "Alat Tangkap",
  BEKAL: "Bekal & BBM",
  KESELAMATAN: "Keselamatan",
} as const;

export function VoyageWorkspace() {
  const state = useJalaNusaState();
  const { activeRole } = useVesselSession();
  const {
    activeTrip: serverTrip,
    isSyncedWithServer,
    syncError,
    clearSyncError,
    toggleItemById,
    refreshActiveTrip,
  } = useChecklist();
  const trip = state.activeTrip;
  const isPetugas = activeRole === "PETUGAS_DERMAGA";

  const [locating, setLocating] = useState(false);
  const [sliderVal, setSliderVal] = useState(0);
  const [actualProfitInput, setActualProfitInput] = useState(740_000);
  const [sarNoted, setSarNoted] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [softWarningPending, setSoftWarningPending] = useState(false);
  const [lastCheckinResult, setLastCheckinResult] =
    useState<CheckinTripResponse | null>(null);
  const [gpsSignalState, setGpsSignalState] =
    useState<ClientGpsSignalState>("ONLINE");
  const [offlineQueueCount, setOfflineQueueCount] = useState(0);
  const [syncingGps, setSyncingGps] = useState(false);
  const [watchdogBusy, setWatchdogBusy] = useState(false);
  const [watchdogNotice, setWatchdogNotice] = useState<string | null>(null);

  const serverTripId = serverTrip?.tripId ?? null;

  const syncOfflineGpsQueue = useCallback(async () => {
    if (!serverTripId || !isSyncedWithServer) return;
    const queue = getOfflineGpsQueue(serverTripId);
    setOfflineQueueCount(queue.length);
    if (queue.length === 0) return;

    setSyncingGps(true);
    try {
      const res = await postTripGpsBatch(serverTripId, queue);
      clearOfflineGpsQueue(serverTripId);
      setOfflineQueueCount(0);
      setGpsSignalState("ONLINE");
      setWatchdogNotice(
        `Berhasil menyinkronkan ${res.savedCount} titik GPS offline ke server.`,
      );
      await refreshActiveTrip();
    } catch {
      setGpsSignalState("OFFLINE");
    } finally {
      setSyncingGps(false);
    }
  }, [serverTripId, isSyncedWithServer, refreshActiveTrip]);

  useEffect(() => {
    if (!serverTripId) {
      setOfflineQueueCount(0);
      return;
    }
    setOfflineQueueCount(getOfflineGpsQueue(serverTripId).length);
    setGpsSignalState(navigator.onLine ? "ONLINE" : "OFFLINE");

    const onOnline = () => {
      setGpsSignalState("ONLINE");
      void syncOfflineGpsQueue();
    };
    const onOffline = () => setGpsSignalState("OFFLINE");

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [serverTripId, syncOfflineGpsQueue]);

  const estimatedBaseProfit = serverTrip
    ? serverTrip.estimatedNetProfit
    : (trip?.estimatedNetProfit ?? 0);

  const needsSoftWarning =
    estimatedBaseProfit > 0 &&
    (actualProfitInput === 0 || actualProfitInput > estimatedBaseProfit * 3);

  const executeCheckIn = async (viaOverride = false) => {
    if (serverTrip && isSyncedWithServer) {
      if (needsSoftWarning && !softWarningPending && !viaOverride) {
        setSoftWarningPending(true);
        setSliderVal(0);
        return;
      }

      setCheckingIn(true);
      setCheckinError(null);
      setSoftWarningPending(false);
      try {
        const res = await postTripCheckin(serverTrip.tripId, actualProfitInput);
        setLastCheckinResult(res);
        setSliderVal(0);
        setSarNoted(false);
        await refreshActiveTrip();
      } catch (err) {
        setCheckinError(
          err instanceof Error ? err.message : "Gagal melakukan Check-In.",
        );
        setSliderVal(0);
      } finally {
        setCheckingIn(false);
      }
      return;
    }

    if (trip) {
      completeTripAndLearn(
        actualProfitInput,
        viaOverride || isPetugas ? "Petugas Dermaga" : "Nakhoda",
      );
      setSliderVal(0);
      setSarNoted(false);
    }
  };

  const persistGpsPoint = async (
    lat: number,
    lng: number,
    source: "browser" | "pesisir",
  ) => {
    const nowIso = new Date().toISOString();
    const nowTime =
      new Date(nowIso).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB";

    recordLastKnownGps({
      lat,
      lng,
      recordedAt: nowTime,
      source,
    });

    if (!serverTrip || !isSyncedWithServer) {
      return;
    }

    if (!navigator.onLine) {
      const next = enqueueOfflineGps(serverTrip.tripId, {
        latitude: lat,
        longitude: lng,
        recordedAt: nowIso,
      });
      setOfflineQueueCount(next.length);
      setGpsSignalState("OFFLINE");
      setWatchdogNotice(
        `Mode Offline GPS: koordinat disimpan lokal (${next.length} titik menunggu sinyal).`,
      );
      return;
    }

    try {
      const res = await postTripGpsSingle(serverTrip.tripId, {
        latitude: lat,
        longitude: lng,
        recordedAt: nowIso,
        zoneState: "ONLINE",
      });
      const dist = res.distanceFromPortKm;
      if (dist !== null && dist >= 15) {
        setGpsSignalState("OFFLINE");
        const next = enqueueOfflineGps(serverTrip.tripId, {
          latitude: lat,
          longitude: lng,
          recordedAt: nowIso,
        });
        setOfflineQueueCount(next.length);
        setWatchdogNotice(
          `Jarak ${dist} km dari dermaga (≥15 km): beacon terakhir terkirim & beralih ke Mode Offline GPS.`,
        );
      } else if (dist !== null && dist >= 12) {
        setGpsSignalState("LEAVING_RANGE");
        setWatchdogNotice(
          `Auto-beacon terkirim (${dist} km dari dermaga, mendekati batas sinyal pesisir).`,
        );
      } else {
        setGpsSignalState("ONLINE");
        setWatchdogNotice("Koordinat GPS HP berhasil disimpan ke server.");
      }
      await refreshActiveTrip();
    } catch {
      const next = enqueueOfflineGps(serverTrip.tripId, {
        latitude: lat,
        longitude: lng,
        recordedAt: nowIso,
      });
      setOfflineQueueCount(next.length);
      setGpsSignalState("OFFLINE");
      setWatchdogNotice(
        `Sinyal lemah: koordinat disimpan ke antrean offline (${next.length} titik).`,
      );
    }
  };

  const handleSimulateOffshoreGps = async () => {
    if (!trip && !serverTrip) return;

    const baseLat =
      serverTrip?.targetZoneLat ??
      serverTrip?.lastKnownGps?.latitude ??
      trip?.lastKnownGps.lat ??
      -7.0512;
    const baseLng =
      serverTrip?.targetZoneLng ??
      serverTrip?.lastKnownGps?.longitude ??
      trip?.lastKnownGps.lng ??
      106.468;

    // Geser ~17.8 km ke selatan agar melewati ambang batas sinyal 15 km
    const offshoreLat = Number((baseLat - 0.16).toFixed(6));
    const offshoreLng = Number((baseLng + 0.02).toFixed(6));
    const nowIso = new Date().toISOString();
    const nowTime =
      new Date(nowIso).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB";

    recordLastKnownGps({
      lat: offshoreLat,
      lng: offshoreLng,
      recordedAt: nowTime,
      source: "pesisir",
    });

    if (!serverTrip || !isSyncedWithServer) {
      setGpsSignalState("OFFLINE");
      setOfflineQueueCount((prev) => prev + 1);
      setWatchdogNotice(
        "Simulasi ≥15 km aktif: auto-beacon terakhir terkirim & beralih ke Mode Offline GPS (mode demo lokal).",
      );
      return;
    }

    setLocating(true);
    try {
      const res = await postTripGpsSingle(serverTrip.tripId, {
        latitude: offshoreLat,
        longitude: offshoreLng,
        recordedAt: nowIso,
        zoneState: "LEAVING_RANGE",
      });

      const next = enqueueOfflineGps(serverTrip.tripId, {
        latitude: Number((offshoreLat - 0.005).toFixed(6)),
        longitude: Number((offshoreLng + 0.004).toFixed(6)),
        recordedAt: new Date(Date.now() + 1000).toISOString(),
      });

      setOfflineQueueCount(next.length);
      setGpsSignalState("OFFLINE");
      setWatchdogNotice(
        res.distanceFromPortKm !== null
          ? `Simulasi ${res.distanceFromPortKm} km dari dermaga: auto-beacon terkirim, Mode Offline GPS aktif (${next.length} titik antre sync).`
          : `Simulasi ≥15 km: auto-beacon terkirim, Mode Offline GPS aktif (${next.length} titik antre sync).`,
      );
      await refreshActiveTrip();
    } catch {
      const next = enqueueOfflineGps(serverTrip.tripId, {
        latitude: offshoreLat,
        longitude: offshoreLng,
        recordedAt: nowIso,
      });
      setOfflineQueueCount(next.length);
      setGpsSignalState("OFFLINE");
      setWatchdogNotice(
        `Simulasi ≥15 km (sinyal terputus): titik disimpan ke antrean offline (${next.length} titik).`,
      );
    } finally {
      setLocating(false);
    }
  };

  const handleRecordGps = () => {
    if (!trip && !serverTrip) return;

    if (!("geolocation" in navigator)) {
      void persistGpsPoint(-7.0512, 106.468, "pesisir");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        void persistGpsPoint(lat, lng, "browser").finally(() =>
          setLocating(false),
        );
      },
      () => {
        void persistGpsPoint(-7.0512, 106.468, "pesisir").finally(() =>
          setLocating(false),
        );
      },
      { timeout: 4000 },
    );
  };

  const handleTriggerWatchdog = async () => {
    if (serverTrip && isSyncedWithServer) {
      setWatchdogBusy(true);
      setWatchdogNotice(null);
      try {
        await postTriggerOverdueWatchdog(serverTrip.tripId, {
          isSimulated: true,
          overrideLat: serverTrip.lastKnownGps?.latitude ?? -7.0512,
          overrideLng: serverTrip.lastKnownGps?.longitude ?? 106.468,
        });
        setWatchdogNotice(
          "Simulasi Overdue Watchdog aktif: cuaca dicek ulang & alert Telegram dikirim.",
        );
        await refreshActiveTrip();
      } catch (err) {
        setWatchdogNotice(
          err instanceof Error
            ? err.message
            : "Gagal memicu simulasi Overdue Watchdog.",
        );
      } finally {
        setWatchdogBusy(false);
      }
      return;
    }

    triggerOverdueWatchdog();
  };

  const handleResolveAlert = async (
    resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR",
  ) => {
    if (serverTrip?.overdueAlert && isSyncedWithServer) {
      setWatchdogBusy(true);
      setWatchdogNotice(null);
      try {
        await patchResolveWatchdogAlert(serverTrip.overdueAlert.alertId, {
          resolutionStatus,
          verificationNotes:
            resolutionStatus === "VERIFIED_ARRIVED"
              ? "Diverifikasi bersandar oleh Petugas Dermaga."
              : "Ditandai perlu koordinasi / eskalasi tim SAR.",
        });
        if (resolutionStatus === "ESCALATED_SAR") {
          setSarNoted(true);
        } else {
          setSarNoted(false);
        }
        setWatchdogNotice(
          resolutionStatus === "VERIFIED_ARRIVED"
            ? "Verifikasi berhasil: alarm ditutup & trip selesai."
            : "Status alert diperbarui: siap eskalasi ke tim SAR.",
        );
        await refreshActiveTrip();
      } catch (err) {
        setWatchdogNotice(
          err instanceof Error
            ? err.message
            : "Gagal memverifikasi peringatan watchdog.",
        );
      } finally {
        setWatchdogBusy(false);
      }
      return;
    }

    if (resolutionStatus === "VERIFIED_ARRIVED") {
      completeTripAndLearn(actualProfitInput, "Petugas Dermaga");
    } else {
      setSarNoted(true);
    }
  };

  const handleSliderChange = (val: number) => {
    setSliderVal(val);
    if (val >= 95 && (serverTrip || trip) && !checkingIn) {
      void executeCheckIn(false);
    }
  };

  const handleSliderRelease = () => {
    if (sliderVal < 95) {
      setSliderVal(0);
    }
  };

  const isAlarm = serverTrip
    ? serverTrip.status === "OVERDUE" || Boolean(serverTrip.overdueAlert)
    : trip?.status === "OVERDUE_ALARM";
  const displayChecklist = serverTrip
    ? serverTrip.checklist.map((c) => ({
        id: String(c.itemId),
        label: c.itemName,
        category: c.category,
        checked: c.isChecked,
        onToggle: () => toggleItemById(c.itemId),
      }))
    : trip
      ? trip.checklist.map((c) => ({
          id: c.id,
          label: c.label,
          category: c.category,
          checked: c.checked,
          onToggle: () => toggleChecklistItem(c.id),
        }))
      : [];
  const checkedCount = displayChecklist.filter((c) => c.checked).length;
  const totalChecklist = displayChecklist.length;

  const traceSteps: TraceStepItem[] = trip
    ? [
        {
          id: "gps",
          toolName: "record_last_known_gps(trip_id, lat, lng)",
          title: "Simpan Lokasi Terakhir Kapal",
          detail: `Titik ${trip.lastKnownGps.lat.toFixed(4)}, ${trip.lastKnownGps.lng.toFixed(4)} tersimpan (${trip.lastKnownGps.recordedAt}).`,
          status: "done",
          timestamp: trip.lastKnownGps.recordedAt,
        },
        {
          id: "watchdog",
          toolName: "trigger_overdue_watchdog(trip_id)",
          title: "Pengingat Telat Pulang (+90 Menit)",
          detail: isAlarm
            ? `Peringatan aktif: ombak dicek ulang (${formatWave(trip.overdueWeather?.waveM ?? 1.9)}) & tautan peta dikirim ke Posko.`
            : `Memantau jam pulang (${trip.returnEta}). Belum ada keterlambatan.`,
          status: isAlarm ? "alarm" : "processing",
          timestamp: trip.overdueWeather?.checkedAt,
        },
        {
          id: "verify",
          toolName: "await_port_officer_verification()",
          title: "Cek oleh Petugas Dermaga",
          detail: isAlarm
            ? "Menunggu petugas dermaga memastikan kondisi kapal sebelum minta bantuan tim SAR."
            : "Aktif hanya jika kapal telat pulang.",
          status: isAlarm ? "waiting_hitl" : "idle",
        },
        {
          id: "checkin",
          toolName: "complete_trip_and_learn(trip_id, profit)",
          title: "Lapor Pulang & Catat Hasil Asli",
          detail:
            "Geser tombol Lapor Pulang saat kapal bersandar agar posko tahu Anda sudah selamat.",
          status: "idle",
        },
      ]
    : [
        {
          id: "gps",
          toolName: "record_last_known_gps(trip_id, lat, lng)",
          title: "Simpan Lokasi Terakhir Kapal",
          detail: "Titik lokasi terakhir ikut tersimpan di arsip perjalanan.",
          status: "done",
        },
        {
          id: "watchdog",
          toolName: "trigger_overdue_watchdog(trip_id)",
          title: "Pengingat Telat Pulang",
          detail: "Pengingat otomatis dimatikan karena kapal sudah bersandar aman.",
          status: "done",
        },
        {
          id: "checkin",
          toolName: "complete_trip_and_learn(trip_id, profit)",
          title: "Lapor Pulang & Catat Hasil Asli",
          detail: "Perkiraan untung berikutnya sudah disesuaikan dari hasil melaut Anda.",
          status: "done",
          timestamp: state.history[0]?.checkedInAt,
        },
        {
          id: "tg-pulang",
          toolName: "send_posko_telegram(trip_id, 'PULANG')",
          title: "Kirim Kabar Selamat ke Posko",
          detail: "Pesan [KAPAL KEMBALI SELAMAT] sudah dikirim ke Grup Posko Dermaga.",
          status: "done",
          timestamp: state.telegramLogs[0]?.timestamp,
        },
      ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 sm:py-6 xl:px-8">
      {/* Bar Info Peran & Reset Demo */}
      <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${
              isAlarm
                ? "bg-danger-50 text-danger-500"
                : trip
                  ? "bg-safe-50 text-safe-700"
                  : "bg-navy-50 text-navy-800"
            }`}
          >
            <Anchor className="size-3.5" aria-hidden />
            {isAlarm
              ? "Peringatan: Kapal Telat Pulang"
              : trip
                ? `Sedang Melaut · ${trip.vesselName}`
                : "Semua Kapal Bersandar Aman"}
          </span>
          <span className="text-slate-500">
            {isPetugas
              ? "Mode Petugas Dermaga: bantu cek kabar kapal & catat kepulangan."
              : "Mode Nakhoda: pantau lokasi terakhir, cek bekal & geser tombol saat tiba."}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            resetDemoTrip();
            setSarNoted(false);
          }}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-navy-50 hover:text-navy-800"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Ulangi Contoh
        </button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(290px,0.9fr)] xl:items-start">
        <div className="space-y-6">
          {/* ==============================================================
              1. KARTU PELAYARAN AKTIF (GPS + WATCHDOG + SLIDER CHECK-IN)
              ============================================================== */}
          {trip ? (
            <>
              <section
                aria-labelledby="active-trip-title"
                className={`rounded-3xl border bg-white p-5 shadow-sm sm:p-6 ${
                  isAlarm ? "border-danger-500 ring-2 ring-danger-500/15" : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                      Pelayaran Aktif · {trip.vesselName} ({trip.captainName})
                    </p>
                    <h1
                      id="active-trip-title"
                      className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
                    >
                      {trip.zoneCode} — {trip.zoneName}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      Target: <strong>{trip.targets.join(" & ")}</strong> · Berangkat{" "}
                      <strong>{trip.departureTime}</strong> · Estimasi Pulang{" "}
                      <strong>{trip.returnEta}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleTriggerWatchdog()}
                    disabled={isAlarm || watchdogBusy}
                    className={`inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition sm:w-auto ${
                      isAlarm
                        ? "bg-danger-50 text-danger-500"
                        : "border border-red-200 bg-danger-50 text-danger-500 shadow-xs hover:bg-red-100 active:scale-95"
                    }`}
                  >
                    <ShieldAlert className="size-4" aria-hidden />
                    {isAlarm
                      ? "Peringatan Telat Aktif"
                      : watchdogBusy
                        ? "Memproses..."
                        : "Demo Juri: Simulasi Kapal Terlambat Pulang"}
                  </button>
                </div>

                {/* Banner Peringatan Watchdog + Verifikasi HITL Petugas Dermaga */}
                {isAlarm && (
                  <div className="mt-4 rounded-2xl border border-danger-500/40 bg-danger-50 p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle
                        className="mt-0.5 size-5 shrink-0 text-danger-500"
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-red-900">
                          [PERINGATAN TERLAMBAT PULANG] Lewat 90 menit dari {trip.returnEta}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-red-800">
                          Hasil cek ombak terbaru ({trip.overdueWeather?.checkedAt}): ombak di{" "}
                          {trip.zoneCode} naik menjadi{" "}
                          <strong>
                            {formatWave(trip.overdueWeather?.waveM ?? 1.9)} (Angin{" "}
                            {trip.overdueWeather?.windKnot ?? 18} knot)
                          </strong>
                          . Pesan &amp; tautan Google Maps sudah masuk Grup Posko Telegram.
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={watchdogBusy}
                            onClick={() =>
                              void handleResolveAlert("VERIFIED_ARRIVED")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-safe-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60"
                          >
                            <ShieldCheck className="size-4" aria-hidden />
                            Verifikasi Petugas: Kapal Sudah Bersandar
                          </button>

                          <button
                            type="button"
                            disabled={watchdogBusy}
                            onClick={() =>
                              void handleResolveAlert("ESCALATED_SAR")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-danger-500 hover:bg-red-50 disabled:opacity-60"
                          >
                            {sarNoted ||
                            serverTrip?.overdueAlert?.resolutionStatus ===
                              "ESCALATED_SAR"
                              ? "✓ Titik Lokasi Siap Dikirim ke Tim SAR"
                              : "Tandai Perlu Koordinasi / Eskalasi SAR"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Sub-panel Last Known GPS */}
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-navy-50/50 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ff6d00] text-[#0e1636]">
                      {gpsSignalState === "OFFLINE" ? (
                        <CloudOff className="size-5" aria-hidden />
                      ) : (
                        <MapPin className="size-5" aria-hidden />
                      )}
                    </span>
                    <div className="text-xs sm:text-sm">
                      <p className="font-extrabold text-slate-900">
                        Lokasi Terakhir:{" "}
                        {(serverTrip?.lastKnownGps?.latitude ?? trip.lastKnownGps.lat).toFixed(4)},{" "}
                        {(serverTrip?.lastKnownGps?.longitude ?? trip.lastKnownGps.lng).toFixed(4)}
                      </p>
                      <p className="text-xs text-slate-600">
                        Terakhir tercatat{" "}
                        {serverTrip?.lastKnownGps
                          ? new Date(serverTrip.lastKnownGps.recordedAt).toLocaleTimeString(
                              "id-ID",
                              { hour: "2-digit", minute: "2-digit" },
                            ) + " WIB"
                          : trip.lastKnownGps.recordedAt}{" "}
                        (
                        {gpsSignalState === "OFFLINE"
                          ? `Mode Offline GPS · ${offlineQueueCount} antre sync`
                          : gpsSignalState === "LEAVING_RANGE"
                            ? "Mendekati batas sinyal 12–15 km"
                            : trip.lastKnownGps.source === "browser"
                              ? "GPS langsung dari HP"
                              : "Sinyal pesisir sekitar 5–15 km"}
                        )
                      </p>
                      {watchdogNotice && (
                        <p className="mt-1 text-[11px] font-semibold text-navy-800">
                          {watchdogNotice}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    <button
                      type="button"
                      onClick={handleRecordGps}
                      disabled={locating}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-white px-2.5 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-50 sm:px-3"
                    >
                      <LocateFixed className="size-3.5 shrink-0" aria-hidden />
                      <span className="truncate">{locating ? "Mencari..." : "Rekam GPS HP"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSimulateOffshoreGps()}
                      disabled={locating}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60 sm:px-3"
                    >
                      <CloudOff className="size-3.5 shrink-0" aria-hidden />
                      <span className="truncate">Simulasi &gt; 15 km</span>
                    </button>
                    {offlineQueueCount > 0 && serverTrip && isSyncedWithServer && (
                      <button
                        type="button"
                        onClick={() => void syncOfflineGpsQueue()}
                        disabled={syncingGps}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 sm:px-3"
                      >
                        <RefreshCw
                          className={`size-3.5 shrink-0 ${syncingGps ? "animate-spin" : ""}`}
                          aria-hidden
                        />
                        <span className="truncate">
                          Sync ({offlineQueueCount})
                        </span>
                      </button>
                    )}
                    <a
                      href={`https://maps.google.com/?q=${(
                        serverTrip?.lastKnownGps?.latitude ?? trip.lastKnownGps.lat
                      ).toFixed(6)},${(
                        serverTrip?.lastKnownGps?.longitude ?? trip.lastKnownGps.lng
                      ).toFixed(6)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-navy-700 px-2.5 py-2 text-xs font-bold text-white transition hover:bg-navy-800 sm:px-3"
                    >
                      <span className="truncate">Google Maps</span>
                      <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                    </a>
                  </div>
                </div>

                {/* Check-In Pulang + Input Profit Aktual (Self-Updating) */}
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-safe-50/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-safe-700">
                        Sudah Sampai Dermaga
                      </p>
                      <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
                        Lapor Pulang &amp; Catat Hasil Bersih
                      </h2>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      Estimasi awal: {formatRupiah(trip.estimatedNetProfit)}
                    </span>
                  </div>

                  {/* Input Profit Aktual */}
                  <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                    <div>
                      <label className="block text-xs font-bold text-slate-700">
                        Profit Bersih Aktual Hari Ini (Rp)
                        <input
                          type="number"
                          step={10000}
                          min={0}
                          value={actualProfitInput}
                          onChange={(e) =>
                            setActualProfitInput(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-base font-extrabold text-slate-900"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {[650_000, 740_000, 820_000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setActualProfitInput(preset)}
                          className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                            actualProfitInput === preset
                              ? "border-safe-700 bg-safe-700 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          {formatRupiah(preset)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Slider Check-In Ramah HP */}
                  <div className="mt-4">
                    <div className="relative flex h-14 items-center overflow-hidden rounded-2xl border-2 border-safe-700/30 bg-white px-3 shadow-inner">
                      <div
                        className="pointer-events-none absolute inset-y-0 left-0 bg-safe-50 transition-all"
                        style={{ width: `${sliderVal}%` }}
                        aria-hidden
                      />
                      <span className="pointer-events-none relative z-10 flex w-full items-center justify-center gap-1.5 pl-10 text-xs font-extrabold text-safe-700 sm:text-sm">
                        <span>
                          {sliderVal > 60
                            ? "Lepaskan di kanan untuk Lapor Pulang!"
                            : "Geser ke Kanan: Lapor Sudah Pulang"}
                        </span>
                        <ChevronRight className="size-4" aria-hidden />
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sliderVal}
                        disabled={checkingIn}
                        onChange={(e) => handleSliderChange(Number(e.target.value))}
                        onMouseUp={handleSliderRelease}
                        onTouchEnd={handleSliderRelease}
                        aria-label="Geser slider Check-In selesai melaut"
                        className="absolute inset-0 z-20 size-full cursor-grab opacity-0 active:cursor-grabbing disabled:cursor-wait"
                      />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute top-1.5 z-10 grid size-10 place-items-center rounded-xl bg-safe-700 text-white shadow-sm"
                        style={{
                          left: `clamp(6px, calc(${sliderVal}% - 20px), calc(100% - 46px))`,
                        }}
                      >
                        <ArrowRight className="size-5" />
                      </span>
                    </div>

                    {softWarningPending && (
                      <div
                        role="alert"
                        className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-warn-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950"
                      >
                        <span>
                          Profit aktual{" "}
                          <strong>{formatRupiah(actualProfitInput)}</strong>{" "}
                          jauh berbeda dari estimasi (
                          {formatRupiah(estimatedBaseProfit)}). Yakin tetap
                          simpan?
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setSoftWarningPending(false)}
                            className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={checkingIn}
                            onClick={() => void executeCheckIn(true)}
                            className="rounded-lg bg-safe-700 px-2.5 py-1 text-xs font-bold text-white"
                          >
                            {checkingIn ? "Menyimpan..." : "Ya, Simpan"}
                          </button>
                        </div>
                      </div>
                    )}

                    {checkinError && (
                      <p
                        role="alert"
                        className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
                      >
                        {checkinError}
                      </p>
                    )}

                    {lastCheckinResult && (
                      <p
                        role="status"
                        className="mt-2 rounded-xl border border-emerald-200 bg-safe-50 px-3 py-2 text-xs font-bold text-safe-700"
                      >
                        Check-In tersimpan oleh{" "}
                        {lastCheckinResult.checkedInByName} (
                        {formatRupiah(lastCheckinResult.actualProfit)}).
                        {lastCheckinResult.closedAlertsCount > 0
                          ? ` ${lastCheckinResult.closedAlertsCount} peringatan Watchdog ditutup.`
                          : ""}
                      </p>
                    )}

                    {isPetugas && (
                      <button
                        type="button"
                        disabled={checkingIn}
                        onClick={() => void executeCheckIn(true)}
                        className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-800 disabled:opacity-60 sm:text-sm"
                      >
                        <ShieldCheck className="size-4" aria-hidden />
                        {checkingIn
                          ? "Memproses Check-In..."
                          : "Petugas Dermaga: Tandai Kapal Sudah Kembali (Bantu Nakhoda)"}
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* ==============================================================
                  2. CEKLIS BEKAL & ALAT TANGKAP INTERAKTIF
                  ============================================================== */}
              <section
                aria-labelledby="checklist-title"
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-navy-50 text-navy-700">
                      <ClipboardCheck className="size-5" aria-hidden />
                    </span>
                    <div>
                      <h2
                        id="checklist-title"
                        className="text-base font-extrabold text-slate-900"
                      >
                        Ceklis Bekal &amp; Alat Tangkap
                      </h2>
                      <p className="text-xs text-slate-500">
                        Dibuat AI sesuai target ikan ({trip.targets.join(" & ")})
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-navy-50 px-3 py-1 text-xs font-extrabold text-navy-800">
                    {checkedCount}/{totalChecklist} siap
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-safe-500 transition-all duration-300"
                    style={{
                      width: `${totalChecklist > 0 ? Math.round((checkedCount / totalChecklist) * 100) : 0}%`,
                    }}
                  />
                </div>

                {syncError && (
                  <div
                    role="alert"
                    className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800"
                  >
                    <span>{syncError}</span>
                    <button
                      type="button"
                      onClick={clearSyncError}
                      className="rounded-lg border border-rose-300 bg-white px-2 py-0.5 text-[11px] font-bold"
                    >
                      Tutup
                    </button>
                  </div>
                )}

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {displayChecklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={item.onToggle}
                        aria-pressed={item.checked}
                        className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition ${
                          item.checked
                            ? "border-emerald-200 bg-safe-50/50"
                            : "border-slate-200 bg-white hover:bg-slate-50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border transition ${
                            item.checked
                              ? "border-safe-700 bg-safe-700 text-white"
                              : "border-slate-300 bg-white"
                          }`}
                        >
                          {item.checked && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span
                            className={`block text-xs font-bold leading-snug ${
                              item.checked ? "text-slate-500 line-through" : "text-slate-900"
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="mt-0.5 inline-block text-[10px] font-semibold uppercase tracking-wider text-navy-600">
                            {CATEGORY_LABEL[item.category]}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          ) : (
            /* Tampilan pasca Check-In selesai */
            <section className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3.5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-safe-50 text-safe-700">
                    <CheckCircle2 className="size-7" aria-hidden />
                  </span>
                  <div>
                    <span className="inline-block rounded-full bg-safe-50 px-2.5 py-0.5 text-[11px] font-bold text-safe-700">
                      Sudah Tercatat
                    </span>
                    <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                      {state.vessel.vesselName} Sudah Bersandar Selamat!
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Kabar selamat sudah dikirim ke Posko Telegram &amp; hasil asli Anda
                      dipakai untuk membuat perkiraan berikutnya makin akurat.
                    </p>
                  </div>
                </div>

                <Link
                  href="/perencana"
                  className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-2xl bg-[#ff6d00] px-5 py-3 text-sm font-bold text-[#0e1636] shadow-md shadow-orange-500/20 hover:brightness-105"
                >
                  <span>Rencanakan Melaut Lagi</span>
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </section>
          )}

          {/* ==============================================================
              3. LOG SIMULASI TELEGRAM POSKO + ARSIP RIWAYAT PELAYARAN
              ============================================================== */}
          <div className="grid gap-5">
            {/* Log Grup Posko Telegram */}
            <section
              aria-labelledby="tg-log-title"
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-600">
                  <Send className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 id="tg-log-title" className="text-base font-extrabold text-slate-900">
                    Log Grup Posko Telegram
                  </h2>
                  <p className="text-xs text-slate-500">
                    Rekaman pesan otomatis ke {state.vessel.homePort}
                  </p>
                </div>
              </div>

              <div className="mt-4 max-h-[340px] space-y-3 overflow-y-auto pr-1">
                {state.telegramLogs.map((log) => (
                  <article
                    key={log.id}
                    className={`rounded-2xl border p-4 text-xs ${
                      log.type === "DARURAT"
                        ? "border-red-200 bg-danger-50/70"
                        : log.type === "PULANG"
                          ? "border-emerald-200 bg-safe-50/60"
                          : "border-slate-200/80 bg-[#f6f9fe]"
                    }`}
                  >
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="font-extrabold text-slate-900">{log.title}</span>
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-500">
                        {log.timestamp}
                      </span>
                    </div>
                    <div className="space-y-1 leading-relaxed text-slate-700">
                      {log.lines.map((line, idx) => (
                        <p key={idx} className="break-words">
                          {line}
                        </p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Arsip Riwayat Pelayaran */}
            <section
              aria-labelledby="history-title"
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
                    <History className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <h2 id="history-title" className="text-base font-extrabold text-slate-900">
                      Catatan Hasil Melaut
                    </h2>
                    <p className="text-xs text-slate-500">
                      Daftar pelayaran selesai &amp; perbandingan hasil
                    </p>
                  </div>
                </div>
              </div>

              <ul className="mt-4 space-y-2.5">
                {state.history.map((item) => {
                  const diff = item.actualProfit - item.estimatedNetProfit;
                  return (
                    <li
                      key={item.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {item.zoneCode} · {item.targets.join(" & ")}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-safe-50 px-2.5 py-1 text-xs font-extrabold text-safe-700 tabular-nums">
                          <TrendingUp className="size-3.5 shrink-0" aria-hidden />
                          {formatRupiah(item.actualProfit)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <Clock className="size-3.5 shrink-0" aria-hidden />
                          {item.checkedInAt} · dicatat oleh {item.verifiedBy}
                        </span>
                        <span
                          className={
                            diff >= 0
                              ? "whitespace-nowrap font-bold text-safe-700"
                              : "whitespace-nowrap font-semibold text-amber-700"
                          }
                        >
                          {diff >= 0
                            ? `Lebih +${formatRupiah(diff)} dari perkiraan`
                            : `Selisih ${formatRupiah(diff)} dari perkiraan`}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>
        </div>

        {/* Kolom Kanan: Panel Live Agent Trace Sticky */}
        <div className="lg:sticky lg:top-24">
          <LiveAgentTrace
            steps={traceSteps}
            title="Alur Pantau Keselamatan"
            subtitle="Catatan lokasi terakhir, pengingat telat pulang & kabar ke Posko"
          />
        </div>
      </div>
    </div>
  );
}
