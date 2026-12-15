"use client";

import { useEffect, useMemo, useState } from "react";
import { useChecklist } from "@/client/component-client/ChecklistProvider";
import ActiveVoyagePreview from "@/client/component-ui/dashboard/ActiveVoyagePreview";
import AssistantCard from "@/client/component-ui/dashboard/AssistantCard";
import DashboardStats, {
  type ZoneSummaryItem,
} from "@/client/component-ui/dashboard/DashboardStats";
import NotificationsPanel from "@/client/component-ui/dashboard/NotificationsPanel";
import QuickActions from "@/client/component-ui/dashboard/QuickActions";
import WeatherMapCard from "@/client/component-ui/dashboard/WeatherMapCard";
import { TideForecastCard } from "@/components/tide/tide-forecast-card";
import {
  demoZones,
  evaluateZone,
  type DemoZone,
} from "@/lib/demo-data";

export default function DashboardClient() {
  const { checkedItems } = useChecklist();
  const [stormMode, setStormMode] = useState(false);
  const [activeZoneId, setActiveZoneId] = useState<DemoZone["id"]>("B");
  const [tripCheckedIn, setTripCheckedIn] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechMessage, setSpeechMessage] = useState<string | null>(null);

  const evaluations: ZoneSummaryItem[] = useMemo(
    () =>
      demoZones.map((zone) => ({
        zone,
        result: evaluateZone(zone, 40, 50, stormMode),
      })),
    [stormMode],
  );

  // Pilih rekomendasi paling untung yang tetap aman ombak (< 1,2 m), atau zona aman terdekat
  const recommended = useMemo(() => {
    const safeSorted = [...evaluations]
      .filter((item) => item.result.waveStatus === "aman")
      .sort((a, b) => b.result.netProfit - a.result.netProfit);
    return safeSorted[0] ?? evaluations[0];
  }, [evaluations]);

  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
      setSpeechMessage("Sedang membacakan info laut dengan suara Indonesia…");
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

  const handleJumpToMap = () => {
    const el = document.getElementById("peta-zona");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="mx-auto w-full max-w-400 space-y-3.5 p-3 sm:p-4">
      <DashboardStats
        stormMode={stormMode}
        onToggleStorm={handleToggleStorm}
        recommended={recommended}
        isSpeaking={isSpeaking}
        onToggleSpeak={handleToggleSpeakSummary}
        speechMessage={speechMessage}
        onJumpToMap={handleJumpToMap}
        tripCheckedIn={tripCheckedIn}
      />

      <QuickActions />

      <section className="grid gap-3.5 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        <WeatherMapCard
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          onSelectZone={setActiveZoneId}
          stormMode={stormMode}
          onToggleStorm={handleToggleStorm}
        />
        <AssistantCard
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          stormMode={stormMode}
          onSpeakText={speakText}
        />
      </section>

      <section className="grid gap-3.5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <ActiveVoyagePreview
          tripCheckedIn={tripCheckedIn}
          onToggleCheckIn={() => setTripCheckedIn((prev) => !prev)}
        />
        <NotificationsPanel
          stormMode={stormMode}
          tripCheckedIn={tripCheckedIn}
        />
      </section>

      <TideForecastCard compact />
    </main>
  );
}
