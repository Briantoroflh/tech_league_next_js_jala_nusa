"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Anchor,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  ExternalLink,
  History,
  LocateFixed,
  MapPin,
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
import { useVesselSession } from "@/client/vessel-session-provider";

const CATEGORY_LABEL = {
  ALAT_TANGKAP: "Alat Tangkap",
  BEKAL: "Bekal & BBM",
  KESELAMATAN: "Keselamatan",
} as const;

export function VoyageWorkspace() {
  const state = useJalaNusaState();
  const { activeRole } = useVesselSession();
  const trip = state.activeTrip;
  const isPetugas = activeRole === "PETUGAS_DERMAGA";

  const [locating, setLocating] = useState(false);
  const [sliderVal, setSliderVal] = useState(0);
  const [actualProfitInput, setActualProfitInput] = useState(740_000);
  const [sarNoted, setSarNoted] = useState(false);

  const handleRecordGps = () => {
    if (!trip) return;
    const nowTime =
      new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }) + " WIB";

    if (!("geolocation" in navigator)) {
      recordLastKnownGps({
        lat: -7.0512,
        lng: 106.468,
        recordedAt: nowTime,
        source: "pesisir",
      });
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        recordLastKnownGps({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          recordedAt: nowTime,
          source: "browser",
        });
        setLocating(false);
      },
      () => {
        recordLastKnownGps({
          lat: -7.0512,
          lng: 106.468,
          recordedAt: nowTime,
          source: "pesisir",
        });
        setLocating(false);
      },
      { timeout: 4000 },
    );
  };

  const handleSliderChange = (val: number) => {
    setSliderVal(val);
    if (val >= 95 && trip) {
      completeTripAndLearn(
        actualProfitInput,
        isPetugas ? "Petugas Dermaga" : "Nakhoda",
      );
      setSliderVal(0);
      setSarNoted(false);
    }
  };

  const handleSliderRelease = () => {
    if (sliderVal < 95) {
      setSliderVal(0);
    }
  };

  const isAlarm = trip?.status === "OVERDUE_ALARM";
  const checkedCount = trip
    ? trip.checklist.filter((c) => c.checked).length
    : 0;
  const totalChecklist = trip ? trip.checklist.length : 0;

  const traceSteps: TraceStepItem[] = trip
    ? [
        {
          id: "gps",
          toolName: "record_last_known_gps(trip_id, lat, lng)",
          title: "Rekam Last Known GPS (Sinyal Pesisir)",
          detail: `Koordinat ${trip.lastKnownGps.lat.toFixed(4)}, ${trip.lastKnownGps.lng.toFixed(4)} tersimpan (${trip.lastKnownGps.recordedAt}).`,
          status: "done",
          timestamp: trip.lastKnownGps.recordedAt,
        },
        {
          id: "watchdog",
          toolName: "trigger_overdue_watchdog(trip_id)",
          title: "Overdue Watchdog (+90 Menit Estimasi)",
          detail: isAlarm
            ? `ALARM AKTIF: Cek ulang Open-Meteo (${formatWave(trip.overdueWeather?.waveM ?? 1.9)}) & kirim link Maps ke Posko.`
            : `Memantau jadwal pulang (${trip.returnEta}). Belum ada keterlambatan.`,
          status: isAlarm ? "alarm" : "processing",
          timestamp: trip.overdueWeather?.checkedAt,
        },
        {
          id: "verify",
          toolName: "await_port_officer_verification()",
          title: "Verifikasi Petugas Dermaga (HITL)",
          detail: isAlarm
            ? "Menunggu Petugas Dermaga verifikasi kondisi di dermaga sebelum eskalasi SAR."
            : "Aktif hanya bila alarm keterlambatan berbunyi.",
          status: isAlarm ? "waiting_hitl" : "idle",
        },
        {
          id: "checkin",
          toolName: "complete_trip_and_learn(trip_id, profit)",
          title: "Check-In Pulang & Self-Updating Profit",
          detail:
            "Geser slider Check-In untuk tutup Watchdog, kirim kabar selamat & kalibrasi zona.",
          status: "idle",
        },
      ]
    : [
        {
          id: "gps",
          toolName: "record_last_known_gps(trip_id, lat, lng)",
          title: "Rekam Last Known GPS",
          detail: "Koordinat terakhir diarsipkan bersama data pelayaran.",
          status: "done",
        },
        {
          id: "watchdog",
          toolName: "trigger_overdue_watchdog(trip_id)",
          title: "Overdue Watchdog",
          detail: "Status Watchdog ditutup aman karena kapal sudah bersandar.",
          status: "done",
        },
        {
          id: "checkin",
          toolName: "complete_trip_and_learn(trip_id, profit)",
          title: "Check-In & Self-Updating Profit",
          detail: `Kalibrasi estimasi zona selesai diperbarui dari hasil aktual lapangan.`,
          status: "done",
          timestamp: state.history[0]?.checkedInAt,
        },
        {
          id: "tg-pulang",
          toolName: "send_posko_telegram(trip_id, 'PULANG')",
          title: "Konfirmasi Selamat ke Telegram",
          detail: "Pesan [KAPAL KEMBALI SELAMAT] terkirim ke Grup Posko Dermaga.",
          status: "done",
          timestamp: state.telegramLogs[0]?.timestamp,
        },
      ];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-8 sm:py-7 lg:px-12">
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
              ? "ALARM WATCHDOG AKTIF"
              : trip
                ? `Berlayar · ${trip.vesselName}`
                : "Semua Kapal Bersandar Aman"}
          </span>
          <span className="text-slate-500">
            {isPetugas
              ? "Mode Petugas Dermaga: verifikasi alarm & bantu Check-In kapal."
              : "Mode Nakhoda: pantau GPS terakhir, ceklis bekal & geser Check-In saat tiba."}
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
          Reset Simulasi Demo
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.55fr_0.9fr] lg:items-start">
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
                    onClick={triggerOverdueWatchdog}
                    disabled={isAlarm}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition ${
                      isAlarm
                        ? "bg-danger-50 text-danger-500"
                        : "border border-red-200 bg-danger-50 text-danger-500 shadow-xs hover:bg-red-100 active:scale-95"
                    }`}
                  >
                    <ShieldAlert className="size-4" aria-hidden />
                    {isAlarm
                      ? "Alarm Watchdog Terpicu"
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
                          Cek ombak ulang Open-Meteo ({trip.overdueWeather?.checkedAt}): ombak di{" "}
                          {trip.zoneCode} meningkat ke{" "}
                          <strong>
                            {formatWave(trip.overdueWeather?.waveM ?? 1.9)} (Angin{" "}
                            {trip.overdueWeather?.windKnot ?? 18} knot)
                          </strong>
                          . Notifikasi + link Google Maps sudah masuk Grup Posko Telegram.
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              completeTripAndLearn(actualProfitInput, "Petugas Dermaga")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-safe-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800"
                          >
                            <ShieldCheck className="size-4" aria-hidden />
                            Verifikasi Petugas: Kapal Sudah Bersandar
                          </button>

                          <button
                            type="button"
                            onClick={() => setSarNoted(true)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-3.5 py-2 text-xs font-bold text-danger-500 hover:bg-red-50"
                          >
                            {sarNoted
                              ? "✓ Koordinat GPS Siap Diteruskan ke Tim SAR"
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
                      <MapPin className="size-5" aria-hidden />
                    </span>
                    <div className="text-xs sm:text-sm">
                      <p className="font-extrabold text-slate-900">
                        Last Known GPS: {trip.lastKnownGps.lat.toFixed(4)},{" "}
                        {trip.lastKnownGps.lng.toFixed(4)}
                      </p>
                      <p className="text-xs text-slate-600">
                        Sinyal terakhir {trip.lastKnownGps.recordedAt} (
                        {trip.lastKnownGps.source === "browser"
                          ? "HTML5 Geolocation HP"
                          : "Sinyal pesisir radius 5–15 km"}
                        )
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRecordGps}
                      disabled={locating}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3 py-2 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
                    >
                      <LocateFixed className="size-3.5" aria-hidden />
                      {locating ? "Merekam..." : "Rekam GPS HP"}
                    </button>
                    <a
                      href={`https://maps.google.com/?q=${trip.lastKnownGps.lat.toFixed(4)},${trip.lastKnownGps.lng.toFixed(4)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-navy-800"
                    >
                      <span>Buka Google Maps</span>
                      <ExternalLink className="size-3.5" aria-hidden />
                    </a>
                  </div>
                </div>

                {/* Check-In Pulang + Input Profit Aktual (Self-Updating) */}
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-safe-50/50 p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-safe-700">
                        Pasca-Sandar · Self-Updating AI
                      </p>
                      <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
                        Check-In Selesai Melaut &amp; Catat Profit Aktual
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
                            ? "Lepaskan di ujung kanan untuk Check-In!"
                            : "Geser Slider: Check-In Selesai Melaut"}
                        </span>
                        <ChevronRight className="size-4" aria-hidden />
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={sliderVal}
                        onChange={(e) => handleSliderChange(Number(e.target.value))}
                        onMouseUp={handleSliderRelease}
                        onTouchEnd={handleSliderRelease}
                        aria-label="Geser slider Check-In selesai melaut"
                        className="absolute inset-0 z-20 size-full cursor-grab opacity-0 active:cursor-grabbing"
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

                    {isPetugas && (
                      <button
                        type="button"
                        onClick={() =>
                          completeTripAndLearn(actualProfitInput, "Petugas Dermaga")
                        }
                        className="mt-2.5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-800 sm:text-sm"
                      >
                        <ShieldCheck className="size-4" aria-hidden />
                        Petugas Dermaga: Tandai Kapal Sudah Kembali (Bantu Nakhoda)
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

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {trip.checklist.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => toggleChecklistItem(item.id)}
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
                      Self-Updating Selesai
                    </span>
                    <h1 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
                      {state.vessel.vesselName} Sudah Bersandar Selamat!
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Laporan Check-In terkirim ke Posko Telegram &amp; hasil aktual telah
                      mengkalibrasi estimasi cuan pada perjalanan berikutnya.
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
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Log Grup Posko Telegram */}
            <section
              aria-labelledby="tg-log-title"
              className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-sky-50 text-sky-600">
                  <Send className="size-4" aria-hidden />
                </span>
                <div>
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
                    className={`rounded-2xl border p-3.5 text-xs ${
                      log.type === "DARURAT"
                        ? "border-red-200 bg-danger-50/70"
                        : log.type === "PULANG"
                          ? "border-emerald-200 bg-safe-50/60"
                          : "border-slate-200/80 bg-[#f6f9fe]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">{log.title}</span>
                      <span className="shrink-0 tabular-nums text-slate-400">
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
                  <span className="grid size-9 place-items-center rounded-xl bg-navy-50 text-navy-700">
                    <History className="size-4" aria-hidden />
                  </span>
                  <div>
                    <h2 id="history-title" className="text-base font-extrabold text-slate-900">
                      Riwayat &amp; Kalibrasi Profit
                    </h2>
                    <p className="text-xs text-slate-500">
                      Arsip pelayaran selesai (self-updating)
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
                      className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-900">
                          {item.zoneCode} · {item.targets.join(" & ")}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-safe-700">
                          <TrendingUp className="size-3.5" aria-hidden />
                          {formatRupiah(item.actualProfit)}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3" aria-hidden />
                          {item.checkedInAt} · oleh {item.verifiedBy}
                        </span>
                        <span className={diff >= 0 ? "font-semibold text-safe-700" : "text-amber-700"}>
                          vs est. {diff >= 0 ? `+${formatRupiah(diff)}` : formatRupiah(diff)} (×
                          {item.calibrationFactorAfter.toFixed(2)})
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
            subtitle="Alur keselamatan GPS, Watchdog & Check-In pasca-sandar"
          />
        </div>
      </div>
    </div>
  );
}
