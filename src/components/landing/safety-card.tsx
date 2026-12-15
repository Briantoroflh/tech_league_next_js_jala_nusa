"use client";

import { useState } from "react";
import { AlertTriangle, ExternalLink, LocateFixed, MapPin, Radio, ShieldCheck } from "lucide-react";

export function SafetyCard() {
  const [coords, setCoords] = useState({
    lat: -7.0512,
    lng: 106.468,
    label: "Koordinat terakhir terdeteksi · 06:15 WIB",
  });
  const [locating, setLocating] = useState(false);
  const [overdueAlert, setOverdueAlert] = useState(false);

  const handleTestGps = () => {
    if (!("geolocation" in navigator)) {
      setCoords({
        lat: -7.0512,
        lng: 106.468,
        label: "Contoh lokasi pesisir (perangkat tanpa GPS)",
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: "Koordinat perangkatmu saat ini",
        });
        setLocating(false);
      },
      () => {
        setCoords({
          lat: -7.0512,
          lng: 106.468,
          label: "Contoh lokasi pesisir (izin lokasi belum aktif)",
        });
        setLocating(false);
      },
      { timeout: 4000 },
    );
  };

  return (
    <section
      aria-labelledby="safety-title"
      className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-navy-800/70 bg-linear-to-br from-[#0c1a42] via-[#12265c] to-[#1a367d] p-5 text-white shadow-md sm:p-6"
    >
      {/* Latar Sonar / Radar Konsentris */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-55"
        aria-hidden="true"
      >
        <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" className="size-full">
          <defs>
            <radialGradient id="sonar-glow" cx="56%" cy="56%" r="48%">
              <stop
                offset="0%"
                stopColor={overdueAlert ? "#fb923c" : "#38bdf8"}
                stopOpacity="0.34"
              />
              <stop
                offset="55%"
                stopColor={overdueAlert ? "#ef4444" : "#1d4ed8"}
                stopOpacity="0.12"
              />
              <stop offset="100%" stopColor="#0c1a42" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="400" height="280" fill="url(#sonar-glow)" />
          <g
            stroke={overdueAlert ? "rgba(251,146,60,0.28)" : "rgba(125,211,252,0.20)"}
            fill="none"
          >
            <circle cx="224" cy="158" r="32" />
            <circle cx="224" cy="158" r="64" strokeDasharray="4 4" />
            <circle cx="224" cy="158" r="98" />
            <circle cx="224" cy="158" r="134" strokeDasharray="6 6" />
            <line x1="80" y1="158" x2="368" y2="158" strokeOpacity="0.45" />
            <line x1="224" y1="20" x2="224" y2="275" strokeOpacity="0.45" />
          </g>
          <circle
            cx="224"
            cy="158"
            r="6"
            fill={overdueAlert ? "#ef4444" : "#ff6d00"}
            stroke="#ffffff"
            strokeWidth="2"
          />
        </svg>
      </div>

      {/* Header Kartu */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-sky-200">
            <ShieldCheck className="size-3.5" aria-hidden />
            Keselamatan Kapal
          </span>
          <h2 id="safety-title" className="mt-2.5 text-xl font-extrabold leading-snug tracking-tight">
            Lokasi Terakhir &amp; Alarm Telat Pulang
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-sky-100/85 sm:text-sm">
            Posisi terakhir disimpan selama sinyal pesisir masih ada. Jika belum lapor pulang lewat
            90 menit dari jadwal, Posko langsung mendapat pesan peringatan dan titik Google Maps.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverdueAlert((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
            overdueAlert
              ? "border-amber-300 bg-amber-500 text-[#0e1636]"
              : "border-white/20 bg-white/10 text-sky-100 hover:bg-white/20"
          }`}
        >
          <Radio className="size-3" aria-hidden />
          {overdueAlert ? "Mode Normal" : "Tes Telat > 90 Menit"}
        </button>
      </div>

      {/* Keterangan Titik Radar + Koordinat GPS + Aksi */}
      <div className="relative z-10 mt-6 space-y-2.5">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/60 px-2.5 py-1 text-[10.5px] font-semibold text-sky-100">
          <span
            className={`size-2 rounded-full ${overdueAlert ? "bg-red-400" : "bg-[#ff6d00]"}`}
            aria-hidden
          />
          Titik terakhir di radar: KM Bahari 02 ({overdueAlert ? "belum lapor pulang" : "sinyal masuk"})
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-navy-950/65 p-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`jn-pin-ping relative grid size-10 shrink-0 place-items-center rounded-xl text-[#0e1636] ${
                overdueAlert ? "bg-amber-400" : "bg-[#ff6d00]"
              }`}
            >
              <MapPin className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-xs font-extrabold sm:text-sm">
                GPS Terakhir: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </strong>
              <small className="block truncate text-[11px] text-sky-200/80">
                {coords.label}
              </small>
            </div>
          </div>

          <a
            href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/12 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/22"
          >
            <span>Buka Google Maps</span>
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              overdueAlert
                ? "bg-amber-500/20 text-amber-200"
                : "bg-emerald-500/18 text-emerald-200"
            }`}
          >
            {overdueAlert ? (
              <AlertTriangle className="size-3.5 text-amber-300" aria-hidden />
            ) : (
              <span className="size-2 rounded-full bg-emerald-400" aria-hidden />
            )}
            {overdueAlert
              ? "Alarm Terpicu · Peringatan terkirim ke Posko"
              : "Siaga · Pantau keterlambatan aktif"}
          </span>

          <button
            type="button"
            onClick={handleTestGps}
            disabled={locating}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-bold text-white transition hover:bg-white/20 disabled:opacity-60"
          >
            <LocateFixed className="size-3.5" aria-hidden />
            {locating ? "Mencari lokasi..." : "Cek GPS Perangkat Ini"}
          </button>
        </div>
      </div>
    </section>
  );
}
