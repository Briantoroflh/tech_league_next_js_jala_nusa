"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudSun, Loader2, RefreshCw, Send } from "lucide-react";
import { formatWave } from "@/client/lib/demo-data";
import {
  fetchSystemStatus,
  type SystemIntegrationItem,
  type SystemStatusPayload,
} from "@/client/lib/weather-api";

const icons = {
  meteo: CloudSun,
  telegram: Send,
  tpi: RefreshCw,
} as const;

const DEFAULT_INTEGRATIONS: SystemIntegrationItem[] = [
  {
    id: "meteo",
    label: "Cuaca Laut",
    state: "degraded",
    detail: "Memeriksa koneksi Open-Meteo...",
    latencyMs: null,
  },
  {
    id: "telegram",
    label: "Notif Telegram",
    state: "degraded",
    detail: "Memeriksa konfigurasi bot Telegram...",
    latencyMs: null,
  },
  {
    id: "tpi",
    label: "Harga TPI",
    state: "degraded",
    detail: "Memuat status sinkronisasi harga TPI...",
    latencyMs: null,
  },
];

function getDotClass(state: SystemIntegrationItem["state"]): string {
  if (state === "online") return "bg-safe-700";
  if (state === "degraded") return "bg-amber-500";
  return "bg-danger-500";
}

export function SystemStatus() {
  const [checking, setChecking] = useState(false);
  const [statusData, setStatusData] = useState<SystemStatusPayload | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [liveWave, setLiveWave] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadStatus = useCallback(async (showWaveSummary = false) => {
    try {
      const payload = await fetchSystemStatus();
      if (!payload) {
        setErrorMessage("Endpoint /api/system/status tidak merespons");
        return;
      }

      setErrorMessage(null);
      setStatusData(payload);

      if (showWaveSummary) {
        if (payload.meteoWaveHeightM !== null) {
          const zoneLabel = payload.meteoZoneName ?? "zona pantauan";
          const suffix = payload.meteoIsFallback ? " (data fallback)" : "";
          setLiveWave(
            `Ombak ${zoneLabel}: ${formatWave(payload.meteoWaveHeightM)}${suffix}`,
          );
        } else {
          setLiveWave("Sumber data ombak tersambung");
        }
      }
    } catch {
      setErrorMessage("Gagal memuat status integrasi sistem");
    } finally {
      const now = new Date();
      setCheckedAt(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        }) + " WIB",
      );
    }
  }, []);

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  const handleCheckLive = async () => {
    setChecking(true);
    await loadStatus(true);
    setChecking(false);
  };

  const integrations = statusData?.integrations ?? DEFAULT_INTEGRATIONS;
  const tpiItem = integrations.find((item) => item.id === "tpi");
  const meteoItem = integrations.find((item) => item.id === "meteo");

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
          {integrations.map((item) => {
            const Icon = icons[item.id];
            return (
              <li
                key={item.id}
                title={item.detail}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-xs font-bold text-slate-700"
              >
                <Icon className="size-3.5 text-navy-700" aria-hidden />
                <span>{item.label}</span>
                <span
                  className={`size-2 rounded-full ${getDotClass(item.state)}`}
                  aria-label={item.detail}
                />
              </li>
            );
          })}
        </ul>

        <span className="text-xs font-semibold text-slate-500">
          {errorMessage ?? tpiItem?.detail ?? "Memuat status sistem..."}
        </span>

        {liveWave && (
          <span className="text-xs font-semibold text-safe-700">
            {liveWave}
            {meteoItem?.latencyMs !== null && meteoItem?.latencyMs !== undefined
              ? ` (${meteoItem.latencyMs} ms)`
              : ""}
            {checkedAt ? ` · ${checkedAt}` : ""}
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
