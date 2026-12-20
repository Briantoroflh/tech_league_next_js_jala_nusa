"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ExternalLink,
  LocateFixed,
  MapPin,
  Radio,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { CartoonRoutePinMap } from "@/client/components/map/cartoon-zone-map";
import { DEMO_PORT } from "@/client/lib/demo-data";

interface SafetyCardProps {
  forcedOverdue?: boolean;
  onToggleOverdue?: () => void;
}

export function SafetyCard({ forcedOverdue, onToggleOverdue }: SafetyCardProps) {
  const [coords, setCoords] = useState({
    lat: -7.0512,
    lng: 106.468,
    label: "Sinyal internet terakhir masuk 06:15 WIB",
  });
  const [locating, setLocating] = useState(false);
  const [internalOverdue, setInternalOverdue] = useState(false);

  const overdueAlert = forcedOverdue ?? internalOverdue;
  const handleToggle = () => {
    if (onToggleOverdue) {
      onToggleOverdue();
    } else {
      setInternalOverdue((v) => !v);
    }
  };

  const handleTestGps = () => {
    if (!("geolocation" in navigator)) {
      setCoords({
        lat: -7.0512,
        lng: 106.468,
        label: "Contoh lokasi pesisir (browser tanpa GPS)",
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: "Koordinat perangkatmu saat ini (sinyal aktif)",
        });
        setLocating(false);
      },
      () => {
        setCoords({
          lat: -7.0512,
          lng: 106.468,
          label: "Contoh lokasi pesisir sebelum offline",
        });
        setLocating(false);
      },
      { timeout: 4000 },
    );
  };

  return (
    <article
      aria-labelledby="safety-title"
      className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      {/* Header Kartu */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-navy-700">
            <ShieldCheck className="size-4" aria-hidden />
            Pelacak Titik GPS Terakhir
          </span>
          <h3
            id="safety-title"
            className="mt-1 text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl"
          >
            Lokasi Terakhir Sebelum Sinyal Hilang
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 sm:text-sm">
            Saat sinyal masih masuk di pesisir, posisi kapal otomatis tersimpan agar Posko tahu titik
            pencarian bila kapal telat pulang.
          </p>
        </div>

        <button
          type="button"
          aria-pressed={overdueAlert}
          onClick={handleToggle}
          className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
            overdueAlert
              ? "border-amber-400 bg-warn-50 text-amber-900"
              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Radio className={`size-3.5 ${overdueAlert ? "animate-pulse text-amber-700" : ""}`} aria-hidden />
          {overdueAlert ? "Kembali Normal" : "Simulasi Sinyal Hilang"}
        </button>
      </div>

      {/* Peta Interaktif Leaflet */}
      <div className="space-y-2">
        <CartoonRoutePinMap
          portLatLng={DEMO_PORT.latLng}
          portLabel="Dermaga"
          targetLatLng={[coords.lat, coords.lng]}
          targetLabel={overdueAlert ? "Terakhir Ada Sinyal (06:15)" : "Sinyal Terakhir KM Bahari 02"}
          showRoute={true}
          signalRadiusKm={11}
          lostSignalPoint={overdueAlert ? [-7.115, 106.348] : null}
          lostSignalLabel="Tengah Laut (Tanpa Internet)"
          statusColor={overdueAlert ? "#f59e0b" : "#ff6d00"}
          badgeText={
            overdueAlert ? "Area Pencarian · Sinyal Hilang > 90m" : "Jangkauan Sinyal Pesisir"
          }
          showZoomControls={true}
          className="h-56 w-full rounded-2xl border-slate-200 sm:h-60"
        />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t-2 border-dashed border-sky-500" aria-hidden />
            Batas sinyal internet pesisir
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#ff6d00]" aria-hidden />
            Titik terakhir sebelum offline
          </span>
          {overdueAlert && (
            <span className="jn-anim-enter inline-flex items-center gap-1.5 font-semibold text-amber-800">
              <WifiOff className="size-3.5" aria-hidden />
              Perkiraan jalur tanpa sinyal
            </span>
          )}
        </div>
      </div>

      {/* Koordinat + Aksi GPS & Google Maps */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50 p-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`jn-pin-ping relative grid size-10 shrink-0 place-items-center rounded-xl text-[#0e1636] ${
                overdueAlert ? "bg-amber-400" : "bg-[#ff6d00]"
              }`}
            >
              <MapPin className="size-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-xs font-extrabold text-slate-900 sm:text-sm">
                Titik Terakhir: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
              </strong>
              <small className="block truncate text-xs text-slate-500">{coords.label}</small>
            </div>
          </div>

          <a
            href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-navy-200 bg-white px-3 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
          >
            <span>Google Maps</span>
            <ExternalLink className="size-3.5" aria-hidden />
          </a>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              overdueAlert ? "bg-warn-50 text-amber-900" : "bg-safe-50 text-safe-700"
            }`}
          >
            {overdueAlert ? (
              <AlertTriangle className="size-3.5 text-amber-700" aria-hidden />
            ) : (
              <span className="size-2 rounded-full bg-safe-700 animate-pulse" aria-hidden />
            )}
            {overdueAlert
              ? "Internet terputus · Alarm titik terakhir dikirim"
              : "Siaga · Titik terakhir aman tersimpan"}
          </span>

          <button
            type="button"
            onClick={handleTestGps}
            disabled={locating}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
          >
            <LocateFixed className="size-3.5 text-navy-700" aria-hidden />
            {locating ? "Mencari lokasi..." : "Cek GPS Perangkat Ini"}
          </button>
        </div>
      </div>
    </article>
  );
}
