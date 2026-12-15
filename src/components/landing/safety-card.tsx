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
import { CartoonRoutePinMap } from "@/components/map/cartoon-zone-map";
import { DEMO_PORT } from "@/lib/demo-data";

export function SafetyCard() {
  const [coords, setCoords] = useState({
    lat: -7.0512,
    lng: 106.468,
    label: "Sinyal internet terakhir masuk 06:15 WIB",
  });
  const [locating, setLocating] = useState(false);
  const [overdueAlert, setOverdueAlert] = useState(false);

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
    <section
      aria-labelledby="safety-title"
      className="flex flex-col justify-between gap-4 rounded-3xl border border-navy-800/70 bg-linear-to-br from-[#0c1a42] via-[#12265c] to-[#1a367d] p-5 text-white shadow-md sm:p-6"
    >
      {/* Header Kartu */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-sky-200">
            <ShieldCheck className="size-3.5" aria-hidden />
            Keselamatan Kapal
          </span>
          <h2 id="safety-title" className="mt-2 text-xl font-extrabold leading-snug tracking-tight">
            Lokasi Terakhir Sebelum Sinyal Hilang
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-sky-100/85 sm:text-sm">
            Saat sinyal seluler masih masuk di pesisir, posisi kapal otomatis tersimpan. Jika kapal
            keluar ke tengah laut tanpa internet dan telat pulang, Posko melacak titik terakhir ini.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverdueAlert((v) => !v)}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
            overdueAlert
              ? "border-amber-300 bg-amber-500 text-[#0e1636]"
              : "border-white/20 bg-white/10 text-sky-100 hover:bg-white/20"
          }`}
        >
          <Radio className="size-3" aria-hidden />
          {overdueAlert ? "Mode Normal" : "Simulasi Sinyal Hilang & Telat"}
        </button>
      </div>

      {/* Peta Interaktif Leaflet: Dermaga -> Batas Sinyal -> Titik Terakhir Sebelum Offline */}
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
          badgeText={overdueAlert ? "Area Pencarian · Sinyal Hilang > 90m" : "Jangkauan Sinyal Internet Pesisir"}
          showZoomControls={true}
          className="h-56 w-full rounded-2xl border-white/20 sm:h-60"
        />

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-sky-100/85">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-3 border-t-2 border-dashed border-sky-400" aria-hidden />
            Batas sinyal internet pesisir
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#ff6d00]" aria-hidden />
            Titik terakhir sebelum offline
          </span>
          {overdueAlert && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
              <WifiOff className="size-3" aria-hidden />
              Jalur perkiraan tanpa sinyal
            </span>
          )}
        </div>
      </div>

      {/* Koordinat + Aksi GPS & Google Maps */}
      <div className="space-y-2.5">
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
                Titik Terakhir: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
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
              ? "Internet terputus · Alarm titik terakhir dikirim ke Posko"
              : "Siaga · Titik terakhir aman tersimpan"}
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
