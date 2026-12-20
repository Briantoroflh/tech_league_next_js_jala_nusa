"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudSun, Loader2, RefreshCw, Send } from "lucide-react";
import { formatWave, systemStatus } from "@/client/lib/demo-data";
import {
  fetchMarketPrices,
  formatSyncShortWib,
} from "@/client/lib/market-api";

const icons = {
  meteo: CloudSun,
  telegram: Send,
  tpi: RefreshCw,
} as const;

const SERVICE_COPY: Record<string, { label: string }> = {
  meteo: { label: "Cuaca Laut" },
  telegram: { label: "Notif Telegram" },
  tpi: { label: "Harga TPI" },
};

export function SystemStatus() {
  const [checking, setChecking] = useState(false);
  const [liveWave, setLiveWave] = useState<string | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [tpiSyncState, setTpiSyncState] = useState<
    "loading" | "synced" | "empty" | "error"
  >("loading");
  const [tpiDetail, setTpiDetail] = useState<string>(
    "Memuat status sinkronisasi harga TPI...",
  );

  const loadTpiStatus = useCallback(async () => {
    try {
      const payload = await fetchMarketPrices();
      if (!payload) {
        setTpiSyncState("error");
        setTpiDetail("Endpoint /api/market/prices tidak merespons");
        return;
      }
      if (payload.lastSyncedAt) {
        setTpiSyncState("synced");
        setTpiDetail(
          `Sinkron terakhir: ${formatSyncShortWib(payload.lastSyncedAt)} · ${payload.commodities.length} komoditas`,
        );
      } else {
        setTpiSyncState("empty");
        setTpiDetail("Belum ada data harga tersinkron hari ini");
      }
    } catch {
      setTpiSyncState("error");
      setTpiDetail("Gagal memuat status sinkronisasi TPI");
    }
  }, []);

  useEffect(() => {
    void loadTpiStatus();
  }, [loadTpiStatus]);

  const handleCheckLive = async () => {
    setChecking(true);
    const t0 = performance.now();
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const [meteoRes] = await Promise.allSettled([
        fetch(
          "https://marine-api.open-meteo.com/v1/marine?latitude=-7.092&longitude=106.365&current=wave_height",
          { signal: controller.signal },
        ),
        loadTpiStatus(),
      ]);
      clearTimeout(timeout);
      setLatencyMs(Math.max(12, Math.round(performance.now() - t0)));
      if (meteoRes.status === "fulfilled" && meteoRes.value.ok) {
        const data = (await meteoRes.value.json()) as {
          current?: { wave_height?: number };
        };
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
      className="scroll-mt-24 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-2xs sm:flex-row sm:items-center"
    >
      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
        <h2
          id="status-title"
          className="text-xs font-extrabold uppercase tracking-wider text-slate-500"
        >
          Koneksi Data:
        </h2>

        <ul className="flex flex-wrap items-center gap-2">
          {systemStatus.map((s) => {
            const Icon = icons[s.id];
            const copy = SERVICE_COPY[s.id] ?? { label: s.label };
            const isTpi = s.id === "tpi";
            const dotClass = isTpi
              ? tpiSyncState === "synced"
                ? "bg-safe-700"
                : tpiSyncState === "empty"
                  ? "bg-amber-600"
                  : tpiSyncState === "loading"
                    ? "bg-slate-400"
                    : "bg-danger-500"
              : s.state === "online"
                ? "bg-safe-700"
                : "bg-danger-500";
            const statusTitle = isTpi
              ? tpiDetail
              : s.state === "online"
                ? "Aktif"
                : "Gangguan";

            return (
              <li
                key={s.id}
                title={statusTitle}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700"
              >
                <Icon className="size-3.5 text-navy-700" aria-hidden />
                <span>{copy.label}</span>
                <span
                  className={`size-2 rounded-full ${dotClass}`}
                  aria-label={statusTitle}
                />
              </li>
            );
          })}
        </ul>

        <span className="text-xs font-semibold text-slate-500">
          {tpiDetail}
        </span>

        {liveWave && (
          <span className="text-xs font-semibold text-safe-700">
            {liveWave}
            {latencyMs !== null ? ` (${latencyMs} ms)` : ""} · {checkedAt}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={handleCheckLive}
        disabled={checking}
        className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3.5 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-100 disabled:opacity-60"
      >
        {checking ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
        ) : (
          <RefreshCw className="size-3.5" aria-hidden />
        )}
        <span>{checking ? "Mengecek..." : "Cek Cuaca Asli"}</span>
      </button>
    </section>
  );
}
