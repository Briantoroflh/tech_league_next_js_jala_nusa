"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldCheck, UserRound, X } from "lucide-react";
import { useChecklist } from "@/client/checklist-provider";
import AdminPoskoDashboard from "@/client/components/dashboard/admin-posko-dashboard";
import DashboardStats, {
  type ZoneSummaryItem,
} from "@/client/components/dashboard/dashboard-stats";
import FishermanQuickPanel from "@/client/components/dashboard/fisherman-quick-panel";
import WeatherMapCard from "@/client/components/dashboard/weather-map-card";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";
import { setActiveRole, useJalaNusaState } from "@/client/lib/jalanusa-store";
import {
  demoZones,
  evaluateZone,
  type DemoZone,
} from "@/client/lib/demo-data";
import {
  analyzeTideHour,
  fetchPelabuhanratuTide,
  formatMeter,
  getFallbackTideDays,
  type TideForecastDataset,
} from "@/lib/tide-data";

function getJakartaHour(): number {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  return Number.isNaN(h) ? 5 : Math.max(0, Math.min(23, h));
}

export default function DashboardClient() {
  const { checkedItems } = useChecklist();
  const state = useJalaNusaState();
  const isPetugas = state.activeRole === "petugas";
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [stormMode, setStormMode] = useState(false);
  const [activeZoneId, setActiveZoneId] = useState<DemoZone["id"]>("B");
  const [tripCheckedIn, setTripCheckedIn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechMessage, setSpeechMessage] = useState<string | null>(null);
  const [currentHour, setCurrentHour] = useState<number>(5);
  const [tideDataset, setTideDataset] = useState<TideForecastDataset>(() => ({
    days: getFallbackTideDays(),
    source: "fallback",
    checkedAtWib: "Contoh pola",
  }));

  useEffect(() => {
    let mounted = true;
    const raf = requestAnimationFrame(() => {
      if (mounted) setCurrentHour(getJakartaHour());
    });
    fetchPelabuhanratuTide().then((next) => {
      if (mounted) setTideDataset(next);
    });
    return () => {
      mounted = false;
      cancelAnimationFrame(raf);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const tideAnalysis = useMemo(
    () => analyzeTideHour(tideDataset.days[0], currentHour),
    [tideDataset.days, currentHour],
  );

  const evaluations: ZoneSummaryItem[] = useMemo(
    () =>
      demoZones.map((zone) => ({
        zone,
        result: evaluateZone(zone, 40, 50, stormMode),
      })),
    [stormMode],
  );

  const recommended = useMemo(() => {
    const safeSorted = [...evaluations]
      .filter((item) => item.result.waveStatus === "aman")
      .sort((a, b) => b.result.netProfit - a.result.netProfit);
    return safeSorted[0] ?? evaluations[0];
  }, [evaluations]);

  const stopSpeech = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeechMessage(null);
  };

  const speakText = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeechMessage(
        "Browser ini belum mendukung suara otomatis. Semua panduan sudah tertulis di layar.",
      );
      setTimeout(() => setSpeechMessage(null), 4000);
      return;
    }

    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const idVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith("id"),
    );
    if (idVoice) utterance.voice = idVoice;
    utterance.lang = "id-ID";
    utterance.rate = 0.96;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setSpeechMessage("Sedang membacakan info laut…");
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeechMessage(null);
    };
    utterance.onerror = () => {
      setIsSpeaking(false);
      setSpeechMessage(
        "Suara tidak dapat diputar di perangkat ini. Anda tetap bisa membaca ringkasan di layar.",
      );
      setTimeout(() => setSpeechMessage(null), 3500);
    };

    synth.speak(utterance);
  };

  const handleToggleSpeakSummary = () => {
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    const readyCount = checkedItems.filter(Boolean).length;
    const totalCount = checkedItems.length;
    const summaryText = `${
      stormMode
        ? `Perhatian Pak Budi, simulasi cuaca buruk aktif. Hindari Zona C karena ombak tinggi. Disarankan pindah aman ke ${recommended.zone.code} ${recommended.zone.name}.`
        : `Halo Pak Budi, hari ini laut aman untuk melaut. Tujuan terbaik adalah ${recommended.zone.code} ${recommended.zone.name}.`
    } Tinggi ombak sekitar ${recommended.result.waveM
      .toString()
      .replace(".", " koma ")} meter, target ikan ${recommended.zone.fish.join(
      " dan ",
    )}, dengan perkiraan untung bersih sekitar ${Math.round(
      recommended.result.netProfit / 1000,
    )} ribu rupiah. Bekal kapal sudah siap ${readyCount} dari ${totalCount} barang.`;

    speakText(summaryText);
  };

  const handleToggleStorm = () => {
    setStormMode((prev) => {
      const next = !prev;
      setActiveZoneId(next ? "A" : "B");
      return next;
    });
  };

  const openTideDialog = () => dialogRef.current?.showModal();
  const estuaryOk = tideAnalysis.estuaryStatus === "aman";

  return (
    <main className="mx-auto w-full max-w-360 space-y-3.5 p-3.5 sm:space-y-5 sm:p-6">
      {/* Pemilih Mode Peran di Awal Dashboard: Nelayan (User) vs Petugas Dermaga (Admin Posko) */}
      <section
        aria-label="Pilih tampilan peran"
        className="flex flex-col justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-sm shadow-slate-900/5 sm:flex-row sm:items-center sm:px-4 sm:py-3"
      >
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold text-slate-900">
            {isPetugas
              ? "Mode Admin Posko (Petugas Dermaga)"
              : `Mode Nelayan (${state.vessel.captainName.split(" ").slice(0, 2).join(" ")} · ${state.vessel.vesselName})`}
          </p>
          <p className="hidden text-[11.5px] text-slate-500 sm:block">
            {isPetugas
              ? "Pantau semua kapal, konfirmasi kepulangan, dan cek laporan Telegram."
              : "Cek ombak aman, perkiraan untung, dan rencanakan melaut hari ini."}
          </p>
        </div>

        <div
          role="group"
          aria-label="Ganti mode dashboard"
          className="grid shrink-0 grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:inline-flex"
        >
          <button
            type="button"
            aria-pressed={!isPetugas}
            onClick={() => setActiveRole("nakhoda")}
            className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              !isPetugas
                ? "bg-white text-navy-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <UserRound className="size-3.5 shrink-0" aria-hidden />
            <span>Nelayan (User)</span>
          </button>
          <button
            type="button"
            aria-pressed={isPetugas}
            onClick={() => setActiveRole("petugas")}
            className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              isPetugas
                ? "bg-navy-800 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span>Posko (Admin)</span>
          </button>
        </div>
      </section>

      {isPetugas ? (
        <AdminPoskoDashboard
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          onSelectZone={setActiveZoneId}
          stormMode={stormMode}
        />
      ) : (
        <>
          {/* KARTU 1: KEPUTUSAN MELAUT HARI INI */}
          <DashboardStats
            stormMode={stormMode}
            onToggleStorm={handleToggleStorm}
            recommended={recommended}
            isSpeaking={isSpeaking}
            onToggleSpeak={handleToggleSpeakSummary}
            speechMessage={speechMessage}
            tripCheckedIn={tripCheckedIn}
            onToggleCheckIn={() => setTripCheckedIn((prev) => !prev)}
            estuaryDepthText={formatMeter(tideAnalysis.current.depthM)}
            estuaryOk={estuaryOk}
            onOpenTide={openTideDialog}
          />

          {/* KARTU 2 & 3: PETA ZONA (KIRI) + 1 KARTU PENDAMPING CEPAT (KANAN) */}
          <section className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,1fr)] xl:items-stretch">
            <WeatherMapCard
              evaluations={evaluations}
              activeZoneId={activeZoneId}
              onSelectZone={setActiveZoneId}
              stormMode={stormMode}
            />

            <FishermanQuickPanel
              evaluations={evaluations}
              activeZoneId={activeZoneId}
              stormMode={stormMode}
              tripCheckedIn={tripCheckedIn}
              tideTimeLabel={tideAnalysis.current.timeLabel}
              tideDepthM={tideAnalysis.current.depthM}
              tideTrend={tideAnalysis.trend}
              tideMessage={tideAnalysis.estuaryMessage}
              onOpenTide={openTideDialog}
              onSpeakText={speakText}
            />
          </section>
        </>
      )}

      {/* Dialog Native: Grafik Pasang Surut 24 Jam */}
      <dialog
        ref={dialogRef}
        aria-labelledby="tide-dialog-title"
        className="m-auto w-[min(94vw,64rem)] rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl backdrop:bg-navy-950/60 backdrop:backdrop-blur-xs sm:p-7"
      >
        <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <h2 id="tide-dialog-title" className="text-lg font-extrabold text-slate-900">
            Grafik Pasang Surut Muara 24 Jam
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Tutup grafik pasang surut"
            className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <TideForecastCard embedded />
      </dialog>
    </main>
  );
}
