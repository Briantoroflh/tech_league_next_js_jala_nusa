"use client";

import { useState } from "react";
import { LocateFixed, MapPin, ShieldCheck } from "lucide-react";

export function SafetyCard() {
  const [coords, setCoords] = useState({ lat: -7.0512, lng: 106.468, label: "contoh data · 06:15 WIB" });
  const [locating, setLocating] = useState(false);

  const handleTestGps = () => {
    if (!("geolocation" in navigator)) {
      setCoords({ lat: -7.0512, lng: 106.468, label: "simulasi pesisir · browser tanpa GPS" });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: "koordinat HP kamu saat ini",
        });
        setLocating(false);
      },
      () => {
        setCoords({
          lat: -7.0512,
          lng: 106.468,
          label: "simulasi pesisir (izin lokasi belum aktif)",
        });
        setLocating(false);
      },
      { timeout: 4000 },
    );
  };

  return (
    <section
      aria-labelledby="safety-title"
      className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-bl from-[#2347a8] to-[#15306f] p-5 text-white shadow-sm sm:p-6"
    >
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-navy-100">
          <ShieldCheck className="size-3.5" aria-hidden />
          Keselamatan Pesisir
        </span>
        <h2 id="safety-title" className="mt-3 text-xl font-extrabold leading-snug tracking-tight">
          Last Known GPS &amp; Watchdog Telat Pulang
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[#dbe3ff]">
          Titik koordinat disimpan saat sinyal masih masuk. Jika telat 90 menit tanpa Check-In,
          Posko mendapat alarm lengkap dengan link Google Maps.
        </p>
      </div>

      <div className="mt-4 space-y-2.5">
        <a
          href={`https://www.google.com/maps?q=${coords.lat},${coords.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-2xl bg-white/12 p-3 transition hover:bg-white/20"
        >
          <span className="jn-pin-ping relative grid size-10 shrink-0 place-items-center rounded-xl bg-[#ff6d00] text-[#0e1636]">
            <MapPin className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 text-sm">
            <strong className="block truncate font-bold">
              GPS terakhir: {coords.lat.toFixed(4)}, {coords.lng.toFixed(4)}
            </strong>
            <small className="block truncate text-xs text-[#c8d3f5]">
              {coords.label} · klik buka Google Maps
            </small>
          </span>
        </a>

        <button
          type="button"
          onClick={handleTestGps}
          disabled={locating}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20 disabled:opacity-60"
        >
          <LocateFixed className="size-3.5" aria-hidden />
          {locating ? "Mendeteksi lokasi browser..." : "Uji Rekam GPS dari Perangkat Ini"}
        </button>
      </div>
    </section>
  );
}
