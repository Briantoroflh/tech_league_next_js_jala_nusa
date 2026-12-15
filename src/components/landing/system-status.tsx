"use client";

import { useState } from "react";
import { CloudSun, Loader2, RefreshCw, Send } from "lucide-react";
import { formatWave, systemStatus } from "@/lib/demo-data";

const icons = {
  meteo: CloudSun,
  telegram: Send,
  tpi: RefreshCw,
} as const;

const SERVICE_COPY: Record<string, { label: string; metric: string }> = {
  meteo: {
    label: "Prakiraan Ombak & Angin (Open-Meteo)",
    metric: "Data tinggi gelombang langsung",
  },
  telegram: {
    label: "Grup Telegram Posko Dermaga",
    metric: "Kirim jadwal berangkat & alarm telat",
  },
  tpi: {
    label: "Daftar Harga Ikan TPI",
    metric: "Perkiraan nilai jual tangkapan terbaru",
  },
};

export function SystemStatus() {
  const [checking, setChecking] = useState(false);
  const [liveWave, setLiveWave] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  const handleCheckLive = async () => {
    setChecking(true);
    const t0 = performance.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const res = await fetch(
        "https://marine-api.open-meteo.com/v1/marine?latitude=-7.092&longitude=106.365&current=wave_height",
        { signal: controller.signal },
      );
      clearTimeout(timeout);
      setLatencyMs(Math.max(12, Math.round(performance.now() - t0)));
      if (res.ok) {
        const data = (await res.json()) as { current?: { wave_height?: number } };
        const h = data.current?.wave_height;
        setLiveWave(
          typeof h === "number"
            ? `Ombak Teluk Timur saat ini: ${formatWave(h)}`
            : "Sumber data ombak tersambung",
        );
      } else {
        setLiveWave("Memakai data contoh: ombak 0,7 m");
      }
    } catch {
      setLatencyMs(null);
      setLiveWave("Sedang offline: memakai data contoh ombak 0,7 m");
    } finally {
      const now = new Date();
      setCheckedAt(
        now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + " WIB",
      );
      setChecking(false);
    }
  };

  return (
    <section
      id="status"
      aria-labelledby="status-title"
      className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="status-title"
            className="text-xs font-bold uppercase tracking-[0.14em] text-navy-700"
          >
            Sumber Data &amp; Koneksi Sistem
          </h2>
          {liveWave && (
            <p className="mt-1 text-xs font-semibold text-safe-700">
              {liveWave} · dicek {checkedAt}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleCheckLive}
          disabled={checking}
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3.5 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-100 disabled:opacity-60"
        >
          {checking ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <RefreshCw className="size-3.5" aria-hidden />
          )}
          <span>{checking ? "Mengecek cuaca..." : "Cek Koneksi Cuaca Asli"}</span>
        </button>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {systemStatus.map((s) => {
          const Icon = icons[s.id];
          const online = s.state === "online";
          const copy = SERVICE_COPY[s.id] ?? { label: s.label, metric: s.detail };
          const subText =
            s.id === "meteo" && latencyMs !== null
              ? `Tersambung (${latencyMs} ms)`
              : copy.metric;

          return (
            <li
              key={s.id}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-3.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-navy-700 shadow-xs">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold leading-snug text-slate-900">
                  {copy.label}
                </p>
                <p className="mt-0.5 truncate text-xs leading-snug text-slate-500">{subText}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide ${
                  online ? "bg-safe-50 text-safe-700" : "bg-danger-50 text-danger-500"
                }`}
              >
                <span
                  className={`size-1.5 rounded-full ${online ? "bg-safe-700" : "bg-danger-500"}`}
                  aria-hidden
                />
                {online ? "Aktif" : "Gangguan"}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
