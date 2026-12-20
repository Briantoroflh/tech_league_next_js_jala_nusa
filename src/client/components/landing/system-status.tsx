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

export function SystemStatus() {
  const [checking, setChecking] = useState(false);
  const [liveWave, setLiveWave] = useState<string | null>(null);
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
      if (meteoRes.status === "fulfilled" && meteoRes.value.ok) {
        const data = (await meteoRes.value.json()) as {
          current?: { wave_height?: number };
        };
        const h = data.current?.wave_height;
        setLiveWave(typeof h === "number" ? `Live ombak Teluk Timur: ${formatWave(h)}` : "API merespons 200 OK");
      } else {
        setLiveWave("Fallback simulasi: ombak 0,7 m");
      }
    } catch {
      setLiveWave("Mode demo offline: simulasi ombak 0,7 m");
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
            Status Integrasi Sistem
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy-800 transition hover:bg-navy-100 disabled:opacity-60"
        >
          {checking ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
          ) : (
            <RefreshCw className="size-3.5" aria-hidden />
          )}
          <span>{checking ? "Mengecek Open-Meteo..." : "Uji Koneksi Live"}</span>
        </button>
      </div>

      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {systemStatus.map((s) => {
          const Icon = icons[s.id];
          const isTpi = s.id === "tpi";
          const detail = isTpi ? tpiDetail : s.detail;
          const badge = isTpi
            ? tpiSyncState === "synced"
              ? {
                  label: "Aktif",
                  cls: "bg-safe-50 text-safe-700",
                  dot: "bg-safe-700",
                }
              : tpiSyncState === "empty"
                ? {
                    label: "Belum Sync",
                    cls: "bg-warn-50 text-amber-800",
                    dot: "bg-amber-600",
                  }
                : tpiSyncState === "loading"
                  ? {
                      label: "Memuat",
                      cls: "bg-slate-100 text-slate-600",
                      dot: "bg-slate-400",
                    }
                  : {
                      label: "Gangguan",
                      cls: "bg-danger-50 text-danger-500",
                      dot: "bg-danger-500",
                    }
            : s.state === "online"
              ? {
                  label: "Aktif",
                  cls: "bg-safe-50 text-safe-700",
                  dot: "bg-safe-700",
                }
              : {
                  label: "Gangguan",
                  cls: "bg-danger-50 text-danger-500",
                  dot: "bg-danger-500",
                };
          return (
            <li
              key={s.id}
              className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-navy-700 shadow-xs">
                <Icon className="size-[18px]" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold leading-snug text-slate-900">{s.label}</p>
                <p className="mt-0.5 text-xs leading-snug text-slate-500">{detail}</p>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge.cls}`}
              >
                <span
                  className={`size-1.5 rounded-full ${badge.dot}`}
                  aria-hidden
                />
                {badge.label}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
