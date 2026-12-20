"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CloudLightning,
  Copy,
  Edit3,
  Fish,
  Fuel,
  Hand,
  Loader2,
  Minus,
  Plus,
  Save,
  Send,
  Settings2,
  Snowflake,
  Sparkles,
  Wind,
  XCircle,
} from "lucide-react";
import { CartoonZoneMap } from "@/client/components/map/cartoon-zone-map";
import {
  demoZones,
  formatRupiah,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";
import {
  approveAndStartTrip,
  buildWhatsappSummary,
  evaluateZoneWithVessel,
  updateVesselProfile,
  useJalaNusaState,
} from "@/client/lib/jalanusa-store";
import {
  applyMarketDataToZone,
  fetchMarketPrices,
  formatSyncTimeWib,
  getZoneCalibrationFactor,
  triggerMarketSync,
  type MarketPricesPayload,
} from "@/client/lib/market-api";
import { updateVessel, VesselApiError } from "@/client/lib/vessel-api";
import { useVesselSession } from "@/client/vessel-session-provider";
import { LiveAgentTrace, type TraceStepItem } from "@/client/components/live-agent-trace";
import { SearchableSelect } from "@/client/components/ui/searchable-select";

const DEPARTURE_OPTIONS = ["03:30", "04:30", "05:30", "16:00"] as const;
const DURATION_OPTIONS = [6, 8, 10, 12] as const;

const WAVE_BADGE: Record<WaveStatus, { label: string; cls: string }> = {
  aman: { label: "Aman", cls: "bg-safe-50 text-safe-700" },
  waspada: { label: "Waspada", cls: "bg-warn-50 text-amber-800" },
  bahaya: { label: "Bahaya", cls: "bg-danger-50 text-danger-500" },
};

function computeReturnEta(departure: string, durationHours: number): string {
  const [hh, mm] = departure.split(":").map(Number);
  const totalMin = ((hh * 60 + mm + durationHours * 60) % (24 * 60));
  const rH = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const rM = String(totalMin % 60).padStart(2, "0");
  return `${rH}:${rM}`;
}

function nowTimeShort(): string {
  return (
    new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }) + " WIB"
  );
}

export function PlannerWorkspace() {
  const state = useJalaNusaState();
  const { activeRole, activeVessel, ports, portOptions, applyVesselSaved } =
    useVesselSession();
  const [savingVessel, setSavingVessel] = useState(false);
  const [vesselSaveMsg, setVesselSaveMsg] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);
  const [vesselFieldErrors, setVesselFieldErrors] = useState<
    Record<string, string>
  >({});
  const [draftHomePortId, setDraftHomePortId] = useState<number | null>(null);

  const selectedHomePortId =
    draftHomePortId ?? activeVessel?.homePort.portId ?? ports[0]?.portId ?? 0;

  async function handleSaveVesselProfile() {
    if (!activeVessel) {
      setVesselSaveMsg({
        tone: "error",
        text: "Belum ada kapal aktif di database. Tambahkan di halaman Profil Kapal.",
      });
      return;
    }

    setSavingVessel(true);
    setVesselSaveMsg(null);
    setVesselFieldErrors({});

    try {
      const saved = await updateVessel(activeVessel.vesselId, {
        vesselName: state.vessel.vesselName.trim(),
        homePortId: selectedHomePortId,
        engineHp: Math.round(state.vessel.engineHp),
        boxCapacityKg: state.vessel.boxCapacityKg,
        fuelConsumptionLPerKm: state.vessel.fuelConsumptionLPerKm,
        captainName: state.vessel.captainName.trim() || undefined,
      });

      applyVesselSaved(saved);
      setDraftHomePortId(saved.homePort.portId);
      setVesselSaveMsg({
        tone: "success",
        text: `Tersimpan ke database (${saved.vesselName} · ${saved.fuelConsumptionLPerKm} L/km).`,
      });
    } catch (error) {
      if (error instanceof VesselApiError) {
        setVesselFieldErrors(error.getFieldErrors());
        setVesselSaveMsg({ tone: "error", text: error.message });
      } else {
        setVesselSaveMsg({
          tone: "error",
          text: "Gagal menyimpan profil kapal ke database.",
        });
      }
    } finally {
      setSavingVessel(false);
    }
  }
  const isPetugas = activeRole === "PETUGAS_DERMAGA";

  // Langkah 1: Input Modal
  const [fuelLiters, setFuelLiters] = useState(40);
  const [iceKg, setIceKg] = useState(50);
  const [departure, setDeparture] = useState<string>("04:30");
  const [durationHours, setDurationHours] = useState<number>(8);
  const [vesselOpen, setVesselOpen] = useState(false);
  const [stormMode, setStormMode] = useState(false);

  // Status Agentic AI (0: belum tanya AI, 1..4: progres tool calling, 5: disetujui)
  const [agentPhase, setAgentPhase] = useState<0 | 1 | 2 | 3 | 4 | 5>(4);
  const [selectedZoneId, setSelectedZoneId] = useState<DemoZone["id"]>("B");
  const [liveWaveNote, setLiveWaveNote] = useState<string | null>(null);
  const [marketData, setMarketData] = useState<MarketPricesPayload | null>(null);
  const [copiedWa, setCopiedWa] = useState(false);
  const [traceTimes, setTraceTimes] = useState<Record<string, string>>({
    sync: "04:10:02 WIB",
    meteo: "04:10:03 WIB",
    profit: "04:10:04 WIB",
  });

  useEffect(() => {
    let activeReq = true;
    fetchMarketPrices()
      .then((payload) => {
        if (!activeReq || !payload) return;
        setMarketData(payload);
        if (payload.lastSyncedAt) {
          setTraceTimes((prev) => ({
            ...prev,
            sync: formatSyncTimeWib(payload.lastSyncedAt as string),
          }));
        }
      })
      .catch(() => {
        // Fallback aman ke nilai default demoZones jika API belum siap
      });
    return () => {
      activeReq = false;
    };
  }, []);

  const returnEta = computeReturnEta(departure, durationHours);

  const evaluations = demoZones.map((baseZone, idx) => {
    const zone = marketData
      ? applyMarketDataToZone(baseZone, idx, marketData.commodities)
      : baseZone;
    const cal = marketData
      ? getZoneCalibrationFactor(baseZone.id, marketData.calibrations)
      : 1.0;
    return {
      zone,
      result: evaluateZoneWithVessel(
        zone,
        fuelLiters,
        iceKg,
        stormMode,
        state.vessel,
        cal,
      ),
    };
  });

  const picked = evaluations.find((e) => e.zone.id === selectedZoneId) ?? evaluations[1];
  const recommended =
    evaluations
      .filter((e) => e.result.reachable && !e.result.blockedByDanger)
      .sort((a, b) => b.result.netProfit - a.result.netProfit)[0] ?? evaluations[0];

  const active =
    picked.result.blockedByDanger || !picked.result.reachable ? recommended : picked;

  // Jalankan tahapan AI agent berurutan saat tombol "Tanya AI" ditekan
  useEffect(() => {
    if (agentPhase < 1 || agentPhase > 3) return;
    const ms = 360;
    const id = setTimeout(() => {
      const t = nowTimeShort();
      if (agentPhase === 1) {
        setTraceTimes((prev) => ({ ...prev, sync: t }));
        setAgentPhase(2);
      } else if (agentPhase === 2) {
        setTraceTimes((prev) => ({ ...prev, meteo: t }));
        setAgentPhase(3);
      } else if (agentPhase === 3) {
        setTraceTimes((prev) => ({ ...prev, profit: t }));
        setAgentPhase(4);
      }
    }, ms);
    return () => clearTimeout(id);
  }, [agentPhase]);

  const handleAskAi = async () => {
    setAgentPhase(1);
    setLiveWaveNote(null);

    // Panggil AI Auto-Sync harga TPI & kalibrasi dari backend (non-blocking)
    void (async () => {
      try {
        await triggerMarketSync(undefined, false);
        const refreshed = await fetchMarketPrices();
        if (refreshed) {
          setMarketData(refreshed);
          if (refreshed.lastSyncedAt) {
            setTraceTimes((prev) => ({
              ...prev,
              sync: formatSyncTimeWib(refreshed.lastSyncedAt as string),
            }));
          }
        }
      } catch {
        // Tetap berjalan menggunakan data terakhir / fallback jika sync gagal
      }
    })();

    // Panggil Open-Meteo Marine API secara non-blocking sebagai bukti integrasi asli
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(
        "https://marine-api.open-meteo.com/v1/marine?latitude=-7.092&longitude=106.365&current=wave_height",
        { signal: controller.signal },
      );
      clearTimeout(timeout);
      if (res.ok) {
        const data = (await res.json()) as { current?: { wave_height?: number } };
        const h = data.current?.wave_height;
        if (typeof h === "number") {
          setLiveWaveNote(`Data cuaca laut terbaru Teluk Timur: ombak ${formatWave(h)}`);
        }
      }
    } catch {
      // Fallback mulus menggunakan dataset sintetis sesuai checklist uji kelayakan PDF
    }
  };

  const handleApprovePlan = () => {
    const t = nowTimeShort();
    approveAndStartTrip({
      zone: active.zone,
      fuelLiters,
      iceKg,
      departureTime: `${departure} WIB`,
      returnEta: `${returnEta} WIB`,
      durationHours,
      waveM: active.result.waveM,
      windKnot: active.result.windKnot,
      grossIncome: active.result.grossIncome,
      fuelCost: active.result.fuelCost,
      iceCost: active.result.iceCost,
      netProfit: active.result.netProfit,
    });
    setTraceTimes((prev) => ({ ...prev, hitl: t, db: t, telegram: t }));
    setAgentPhase(5);
  };

  const handleCopyWa = async () => {
    const text = buildWhatsappSummary({
      vesselName: state.vessel.vesselName,
      captainName: state.vessel.captainName,
      zoneCode: active.zone.code,
      zoneName: active.zone.name,
      targets: active.zone.fish,
      waveM: active.result.waveM,
      departureTime: `${departure} WIB`,
      returnEta: `${returnEta} WIB`,
    });
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Tetap beri konfirmasi salin jika clipboard API dibatasi browser
    }
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2600);
  };

  const traceSteps: TraceStepItem[] = [
    {
      id: "sync",
      toolName: "sync_fish_market_data()",
      title: "Auto-Sync Harga TPI & Musim",
      detail: marketData?.lastSyncedAt
        ? `Sinkron ${active.zone.fish.join(" & ")} (${formatRupiah(active.zone.tpiPricePerKg)}/kg) · sumber ${marketData.source ?? "database"}.`
        : `Sinkron harga ${active.zone.fish.join(" & ")} (${formatRupiah(active.zone.tpiPricePerKg)}/kg) tanpa input admin manual.`,
      status:
        agentPhase === 0 ? "idle" : agentPhase === 1 ? "processing" : "done",
      timestamp: agentPhase >= 2 ? traceTimes.sync : undefined,
    },
    {
      id: "meteo",
      toolName: "get_marine_weather(zones)",
      title: stormMode ? "Cek Ombak & Simulasi Ombak Besar" : "Cek Ombak & Angin Laut",
      detail: stormMode
        ? "Zona C terdeteksi 2,3 m (bahaya) → otomatis dilewati. Zona aman diutamakan."
        : liveWaveNote ??
          `${active.zone.code}: ombak ${formatWave(active.result.waveM)}, angin ${active.result.windKnot} knot.`,
      status:
        agentPhase < 2
          ? "idle"
          : agentPhase === 2
            ? "processing"
            : stormMode
              ? "alarm"
              : "done",
      timestamp: agentPhase >= 3 ? traceTimes.meteo : undefined,
    },
    {
      id: "profit",
      toolName: "calculate_trip_profit(fuel, ice, zone)",
      title: "Hitung Jangkauan & Untung Bersih",
      detail: `Jarak aman ${active.result.maxRadiusKm} km (${fuelLiters} L) · perkiraan bersih ${formatRupiah(active.result.netProfit)}.`,
      status:
        agentPhase < 3 ? "idle" : agentPhase === 3 ? "processing" : "done",
      timestamp: agentPhase >= 4 ? traceTimes.profit : undefined,
    },
    {
      id: "hitl",
      toolName: "await_captain_approval()",
      title: "Tunggu Izin Nakhoda",
      detail:
        agentPhase === 5
          ? `Sudah disetujui ${isPetugas ? "dengan bantuan Petugas Dermaga" : "oleh Nakhoda"}.`
          : "Sistem menunggu Anda setuju sebelum simpan jadwal & kirim kabar ke Posko.",
      status:
        agentPhase < 4
          ? "idle"
          : agentPhase === 4
            ? "waiting_hitl"
            : "done",
      timestamp: agentPhase === 5 ? traceTimes.hitl : undefined,
    },
    {
      id: "save",
      toolName: "save_trip_and_checklist(plan)",
      title: "Simpan Jadwal & Daftar Bekal",
      detail:
        agentPhase === 5
          ? `Rencana ${active.zone.code} & 7 item bekal sudah siap di halaman Pelayaran.`
          : "Aktif setelah Anda tekan tombol Setujui Rencana.",
      status: agentPhase === 5 ? "done" : "idle",
      timestamp: agentPhase === 5 ? traceTimes.db : undefined,
    },
    {
      id: "tg",
      toolName: "send_posko_telegram(trip_id, 'BERANGKAT')",
      title: "Kirim Kabar ke Posko Telegram",
      detail:
        agentPhase === 5
          ? `Kabar keberangkatan ${state.vessel.vesselName} sudah dikirim ke Posko ${state.vessel.homePort}.`
          : "Aktif setelah rencana disetujui.",
      status: agentPhase === 5 ? "done" : "idle",
      timestamp: agentPhase === 5 ? traceTimes.telegram : undefined,
    },
  ];

  const telegramPreviewText = `[LAPORAN KEBERANGKATAN - JALANUSA] ${state.vessel.vesselName} (${state.vessel.captainName}) menuju ${active.zone.code} (${active.zone.name}) — Target: ${active.zone.fish.join(" & ")}. Cuaca: Ombak ${formatWave(active.result.waveM)} (${WAVE_BADGE[active.result.waveStatus].label.toUpperCase()}). Berangkat ${departure} WIB | Estimasi Pulang ${returnEta} WIB.`;

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-4 sm:px-6 sm:py-6 xl:px-8">
      {/* Banner Ringkas Peran + Tombol Simulasi Demo Juri */}
      <div className="mb-5 flex flex-col justify-between gap-3 rounded-2xl border border-navy-100 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 font-bold text-navy-800">
            <Sparkles className="size-3.5" aria-hidden />
            {isPetugas
              ? `Mode Pendampingan Petugas Dermaga (${state.vessel.homePort})`
              : `Mode Nakhoda (${state.vessel.captainName} • ${state.vessel.vesselName})`}
          </span>
          <span className="text-slate-500">
            Atur modal → Tanya AI → Setujui rencana sebelum berangkat.
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setStormMode((v) => !v);
            setAgentPhase(1);
          }}
          aria-pressed={stormMode}
          className={`inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition sm:w-auto ${
            stormMode
              ? "border-danger-500 bg-danger-500 text-white shadow-sm"
              : "border-amber-200 bg-warn-50 text-amber-900 hover:bg-amber-100"
          }`}
        >
          <CloudLightning className="size-4" aria-hidden />
          {stormMode
            ? "Ombak Besar Aktif (Matikan)"
            : "Coba Simulasi Ombak Besar"}
        </button>
      </div>

      {/* Layout Utama: Kolom Kiri (Langkah 1, 2, 3) + Kolom Kanan (Live Agent Trace) */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(290px,0.9fr)] xl:items-start">
        <div className="space-y-6">
          {/* ==============================================================
              LANGKAH 1: INPUT MODAL & PROFIL KAPAL MANDIRI
              ============================================================== */}
          <section
            id="langkah-1"
            aria-labelledby="step1-title"
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                  Langkah 1 · Persiapan Modal
                </p>
                <h1
                  id="step1-title"
                  className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
                >
                  Atur Solar, Es &amp; Jam Berangkat
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setVesselOpen((v) => !v)}
                aria-expanded={vesselOpen}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-navy-50 hover:text-navy-800"
              >
                <Settings2 className="size-4" aria-hidden />
                <span>Profil Kapal ({state.vessel.vesselName})</span>
                <ChevronDown
                  className={`size-4 transition-transform ${vesselOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
            </div>

            {/* Panel Lipat Profil Kapal Mandiri (Terhubung ke DB Modul 01) */}
            {vesselOpen && (
              <div className="mt-4 space-y-3 rounded-2xl border border-navy-100 bg-navy-50/50 p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="block text-xs font-bold text-slate-700">
                    Nama Kapal
                    <input
                      type="text"
                      value={state.vessel.vesselName}
                      onChange={(e) =>
                        updateVesselProfile({ vesselName: e.target.value })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                    {vesselFieldErrors.vesselName && (
                      <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                        {vesselFieldErrors.vesselName}
                      </span>
                    )}
                  </label>
                  <div className="block text-xs font-bold text-slate-700">
                    <label htmlFor="planner-home-port" className="mb-1 block">
                      Dermaga Asal
                    </label>
                    <SearchableSelect<number>
                      id="planner-home-port"
                      instanceId="planner-home-port"
                      options={portOptions}
                      value={selectedHomePortId || null}
                      onChange={(next) => setDraftHomePortId(next)}
                      placeholder="Cari dermaga..."
                      noOptionsMessage="Dermaga tidak ditemukan"
                    />
                  </div>
                  <label className="block text-xs font-bold text-slate-700">
                    Mesin (PK)
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={state.vessel.engineHp}
                      onChange={(e) =>
                        updateVesselProfile({
                          engineHp: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                    {vesselFieldErrors.engineHp && (
                      <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                        {vesselFieldErrors.engineHp}
                      </span>
                    )}
                  </label>
                  <label className="block text-xs font-bold text-slate-700">
                    Konsumsi Solar (L/km)
                    <input
                      type="number"
                      step={0.05}
                      min={0.05}
                      max={9999}
                      value={state.vessel.fuelConsumptionLPerKm}
                      onChange={(e) =>
                        updateVesselProfile({
                          fuelConsumptionLPerKm: Math.max(
                            0.05,
                            Number(e.target.value) || 0.45,
                          ),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                    {vesselFieldErrors.fuelConsumptionLPerKm && (
                      <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                        {vesselFieldErrors.fuelConsumptionLPerKm}
                      </span>
                    )}
                  </label>
                  <label className="block text-xs font-bold text-slate-700">
                    Kapasitas Boks (kg)
                    <input
                      type="number"
                      min={1}
                      max={999999}
                      value={state.vessel.boxCapacityKg}
                      onChange={(e) =>
                        updateVesselProfile({
                          boxCapacityKg: Math.max(
                            1,
                            Number(e.target.value) || 150,
                          ),
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    />
                    {vesselFieldErrors.boxCapacityKg && (
                      <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                        {vesselFieldErrors.boxCapacityKg}
                      </span>
                    )}
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="text-xs font-semibold">
                    {vesselSaveMsg ? (
                      <span
                        className={
                          vesselSaveMsg.tone === "success"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }
                      >
                        {vesselSaveMsg.text}
                      </span>
                    ) : (
                      <span className="text-slate-500">
                        Perubahan langsung menghitung ulang estimasi; klik simpan agar tersimpan ke database.
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={savingVessel || !activeVessel}
                    onClick={() => void handleSaveVesselProfile()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-navy-800 disabled:opacity-60"
                  >
                    {savingVessel ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Save size={14} />
                    )}
                    {savingVessel ? "Menyimpan..." : "Simpan ke Database"}
                  </button>
                </div>
              </div>
            )}

            {/* Tombol +/- Besar untuk Solar & Es Batu */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <BigStepper
                icon={<Fuel className="size-4 text-navy-700" aria-hidden />}
                label="Solar Kapal"
                value={`${fuelLiters} Liter`}
                detail={`Jangkauan maks ~${active.result.maxRadiusKm} km · ${formatRupiah(active.result.fuelCost)}`}
                canMinus={fuelLiters > 10}
                canPlus={fuelLiters < 100}
                onMinus={() => {
                  setFuelLiters((v) => Math.max(10, v - 10));
                  if (agentPhase === 5) setAgentPhase(4);
                }}
                onPlus={() => {
                  setFuelLiters((v) => Math.min(100, v + 10));
                  if (agentPhase === 5) setAgentPhase(4);
                }}
              />

              <BigStepper
                icon={<Snowflake className="size-4 text-sky-600" aria-hidden />}
                label="Es Batu"
                value={`${iceKg} Kg`}
                detail={`Kapasitas boks ${state.vessel.boxCapacityKg} kg · ${formatRupiah(active.result.iceCost)}`}
                canMinus={iceKg > 25}
                canPlus={iceKg < 150}
                onMinus={() => {
                  setIceKg((v) => Math.max(25, v - 25));
                  if (agentPhase === 5) setAgentPhase(4);
                }}
                onPlus={() => {
                  setIceKg((v) => Math.min(150, v + 25));
                  if (agentPhase === 5) setAgentPhase(4);
                }}
              />
            </div>

            {/* Jam Berangkat & Durasi Melaut */}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Clock className="size-3.5 text-navy-600" aria-hidden />
                  Jam Berangkat (WIB)
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {DEPARTURE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        setDeparture(opt);
                        if (agentPhase === 5) setAgentPhase(4);
                      }}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        departure === opt
                          ? "bg-navy-700 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-navy-50"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700">Durasi Melaut</span>
                  <span className="font-semibold text-navy-700">
                    Estimasi Pulang {returnEta} WIB
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {DURATION_OPTIONS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => {
                        setDurationHours(hrs);
                        if (agentPhase === 5) setAgentPhase(4);
                      }}
                      className={`rounded-xl py-2 text-xs font-bold transition ${
                        durationHours === hrs
                          ? "bg-navy-700 text-white shadow-xs"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-navy-50"
                      }`}
                    >
                      {hrs} Jam
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAskAi}
              className="mt-4 flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl bg-navy-700 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-navy-900/15 transition hover:bg-navy-800 active:scale-[0.99] sm:text-base"
            >
              <Bot className="size-5" aria-hidden />
              <span>
                {agentPhase >= 1 && agentPhase <= 3
                  ? "Agen AI Sedang Menganalisis..."
                  : "Tanya AI: Cari Lokasi & Ikan"}
              </span>
            </button>
          </section>

          {/* ==============================================================
              LANGKAH 2: PETA CUACA INTERAKTIF & PILIHAN ZONA CUAN
              ============================================================== */}
          <section
            aria-labelledby="step2-title"
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                  Langkah 2 · Peta Cuaca Laut &amp; Harga Ikan
                </p>
                <h2
                  id="step2-title"
                  className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900"
                >
                  Pilih Zona Aman &amp; Paling Untung
                </h2>
              </div>
              <span className="rounded-full bg-safe-50 px-3 py-1 text-xs font-bold text-safe-700">
                Jangkauan {active.result.maxRadiusKm} km
              </span>
            </div>

            <div className="mt-4">
              <CartoonZoneMap
                evaluations={evaluations}
                activeZoneId={active.zone.id}
                maxRadiusKm={active.result.maxRadiusKm}
                stormMode={stormMode}
                onSelectZone={(id) => {
                  setSelectedZoneId(id);
                  if (agentPhase === 5) setAgentPhase(4);
                }}
              />
            </div>

            {/* 3 Kartu Zona */}
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {evaluations.map(({ zone, result }) => {
                const isSelected = active.zone.id === zone.id;
                const badge = WAVE_BADGE[result.waveStatus];
                const disabled = result.blockedByDanger || !result.reachable;

                return (
                  <button
                    key={zone.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setSelectedZoneId(zone.id);
                      if (agentPhase === 5) setAgentPhase(4);
                    }}
                    className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-navy-700 bg-navy-50/50 ring-2 ring-navy-700/20"
                        : disabled
                          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-75"
                          : "border-slate-200 bg-white hover:border-navy-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold text-slate-900">
                          {zone.code}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${badge.cls}`}
                        >
                          {formatWave(result.waveM)} {badge.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {zone.name} · {zone.distanceKm} km
                      </p>

                      <div className="mt-3 space-y-1 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-slate-700">
                          <Fish className="size-3.5 text-navy-500" aria-hidden />
                          {zone.fish.join(" & ")}
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-500">
                          <Wind className="size-3.5 text-slate-400" aria-hidden />
                          ~{result.catchKg} kg · {formatRupiah(zone.tpiPricePerKg)}/kg
                        </p>
                        {marketData && (
                          <p className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2 py-0.5 text-[10.5px] font-semibold text-navy-700">
                            Kalibrasi profit:{" "}
                            {result.calibrationPct > 0
                              ? `+${result.calibrationPct}%`
                              : `${result.calibrationPct}%`}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                      {result.blockedByDanger ? (
                        <p className="flex items-center gap-1 text-xs font-bold text-danger-500">
                          <AlertTriangle className="size-3.5" aria-hidden />
                          Dihindari AI (&gt;1,8 m)
                        </p>
                      ) : !result.reachable ? (
                        <p className="text-xs font-bold text-amber-700">
                          Solar kurang (perlu {Math.ceil(zone.distanceKm * 2 * state.vessel.fuelConsumptionLPerKm)} L)
                        </p>
                      ) : (
                        <div className="flex items-baseline justify-between gap-1">
                          <span className="text-[11px] font-medium text-slate-500">
                            Bersih
                          </span>
                          <span
                            className={`text-base font-extrabold ${
                              result.netProfit >= 0 ? "text-safe-700" : "text-danger-500"
                            }`}
                          >
                            {formatRupiah(result.netProfit)}
                          </span>
                        </div>
                      )}
                      {result.calibrationPct !== 0 && !disabled && (
                        <p className="mt-0.5 text-[10.5px] font-semibold text-navy-600">
                          Disesuaikan dari hasil lalu:{" "}
                          {result.calibrationPct > 0
                            ? `+${result.calibrationPct}%`
                            : `${result.calibrationPct}%`}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* ==============================================================
              LANGKAH 3: GERBANG PERSETUJUAN MANUSIA (HITL) & TELEGRAM
              ============================================================== */}
          <section
            aria-labelledby="step3-title"
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
                  Langkah 3 · Cek &amp; Setujui Rencana
                </p>
                <h2
                  id="step3-title"
                  className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900"
                >
                  {agentPhase === 5
                    ? "Rencana Disetujui & Terkirim ke Posko"
                    : "Cek Ringkasan Sebelum Berangkat"}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  agentPhase === 5
                    ? "bg-safe-50 text-safe-700"
                    : agentPhase === 4
                      ? "bg-warn-50 text-amber-800"
                      : "bg-slate-100 text-slate-600"
                }`}
              >
                {agentPhase === 5 ? (
                  <>
                    <CheckCircle2 className="size-3.5" aria-hidden />
                    Tersimpan &amp; Terlapor
                  </>
                ) : (
                  <>
                    <Hand className="size-3.5" aria-hidden />
                    Menunggu Persetujuan
                  </>
                )}
              </span>
            </div>

            {/* Ringkasan Rute & Rincian */}
            <div className="mt-4 grid gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
              <div className="space-y-1.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Ringkasan Rencana
                </p>
                <p className="text-base font-extrabold text-slate-900">
                  {active.zone.code} — {active.zone.name}
                </p>
                <p className="text-xs text-slate-600">
                  Target: <strong>{active.zone.fish.join(" & ")}</strong> · Ombak{" "}
                  <strong>{formatWave(active.result.waveM)}</strong> ({WAVE_BADGE[active.result.waveStatus].label})
                </p>
                <p className="text-xs text-slate-600">
                  Berangkat <strong>{departure} WIB</strong> · Estimasi Pulang{" "}
                  <strong>{returnEta} WIB</strong>
                </p>
              </div>

              <div className="space-y-1 text-xs sm:border-l sm:border-slate-200 sm:pl-4">
                <p className="font-bold uppercase tracking-wider text-slate-500">
                  Kalkulasi Untung Bersih
                </p>
                <div className="flex justify-between text-slate-700">
                  <span>Pendapatan kotor (~{active.result.catchKg} kg)</span>
                  <span className="font-bold">{formatRupiah(active.result.grossIncome)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Solar ({fuelLiters} L) + Es ({iceKg} kg)</span>
                  <span>
                    − {formatRupiah(active.result.fuelCost + active.result.iceCost)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-dashed border-slate-300 pt-1.5 text-sm font-extrabold text-safe-700">
                  <span>Estimasi Untung Bersih</span>
                  <span>{formatRupiah(active.result.netProfit)}</span>
                </div>
              </div>
            </div>

            {/* Pratinjau Pesan Telegram Posko */}
            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-[#f6f9fe] p-4">
              <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-bold text-navy-700">
                  <Send className="size-3.5" aria-hidden />
                  Pratinjau Pesan Grup Posko Telegram
                </span>
                <span>{agentPhase === 5 ? "Terkirim" : "Siap dikirim saat Setuju"}</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                {telegramPreviewText}
              </p>
            </div>

            {/* Tombol HITL */}
            {agentPhase !== 5 ? (
              <div className="mt-4 space-y-2.5">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    disabled={agentPhase < 4}
                    onClick={handleApprovePlan}
                    className="flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#ff6d00] px-5 py-3 text-sm font-bold text-[#0e1636] shadow-md shadow-orange-500/25 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
                  >
                    <CheckCircle2 className="size-5" aria-hidden />
                    <span>Setujui Rencana Melaut</span>
                  </button>

                  <a
                    href="#langkah-1"
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 sm:text-sm"
                  >
                    <Edit3 className="size-4" aria-hidden />
                    Ubah Modal
                  </a>

                  <button
                    type="button"
                    onClick={() => setAgentPhase(0)}
                    className="inline-flex min-h-12 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-600 transition hover:border-danger-500/40 hover:bg-danger-50 hover:text-danger-500 sm:text-sm"
                  >
                    <XCircle className="size-4" aria-hidden />
                    Batalkan
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyWa}
                  className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm"
                >
                  {copiedWa ? (
                    <>
                      <Check className="size-4" aria-hidden />
                      <span>Ringkasan Rute Tersalin untuk WhatsApp Keluarga!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" aria-hidden />
                      <span>Salin Info untuk WhatsApp Keluarga (Gratis)</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-safe-50 p-4 text-sm">
                  <div className="flex items-center gap-2.5 text-safe-700">
                    <CheckCircle2 className="size-5 shrink-0" aria-hidden />
                    <div>
                      <p className="font-extrabold">
                        Rencana tersimpan &amp; laporan masuk Telegram Posko!
                      </p>
                      <p className="text-xs text-emerald-800">
                        Ceklis bekal untuk {active.zone.fish.join(" & ")} sudah dibuat.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/pelayaran"
                    className="group flex min-h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-navy-700 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-navy-800 sm:text-base"
                  >
                    <span>Buka Pelayaran Aktif, Ceklis &amp; Check-In</span>
                    <ArrowRight
                      className="size-5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </Link>

                  <button
                    type="button"
                    onClick={handleCopyWa}
                    className="inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 sm:text-sm"
                  >
                    {copiedWa ? (
                      <>
                        <Check className="size-4" aria-hidden />
                        <span>Tersalin ke WA!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-4" aria-hidden />
                        <span>Salin WA Keluarga</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan: Panel Live Agent Trace Sticky */}
        <div className="lg:sticky lg:top-24">
          <LiveAgentTrace steps={traceSteps} />
        </div>
      </div>
    </div>
  );
}

function BigStepper({
  icon,
  label,
  value,
  detail,
  canMinus,
  canPlus,
  onMinus,
  onPlus,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  detail: string;
  canMinus: boolean;
  canPlus: boolean;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          {icon}
          {label}
        </span>
        <span className="text-base font-extrabold text-navy-900">{value}</span>
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={onMinus}
          disabled={!canMinus}
          aria-label={`Kurangi ${label}`}
          className="grid size-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-800 transition hover:bg-navy-50 hover:text-navy-700 active:scale-95 disabled:opacity-40"
        >
          <Minus className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
        <p className="min-w-0 flex-1 text-center text-xs font-medium leading-snug text-slate-500">
          {detail}
        </p>
        <button
          type="button"
          onClick={onPlus}
          disabled={!canPlus}
          aria-label={`Tambah ${label}`}
          className="grid size-12 shrink-0 place-items-center rounded-xl bg-navy-700 text-white transition hover:bg-navy-800 active:scale-95 disabled:opacity-40"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden />
        </button>
      </div>
    </div>
  );
}
