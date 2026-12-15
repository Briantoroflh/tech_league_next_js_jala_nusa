"use client";

import { FormEvent, useState } from "react";
import {
  Bot,
  ChevronRight,
  Send,
  Sparkles,
  Volume2,
} from "lucide-react";
import type { ZoneSummaryItem } from "@/client/component-ui/dashboard/DashboardStats";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
} from "@/lib/demo-data";

interface AssistantCardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  stormMode: boolean;
  onSpeakText: (text: string) => void;
}

const QUICK_PROMPTS = [
  "Hari ini aman berangkat?",
  "Ikan apa yang paling untung?",
  "Kalau ombak besar ke mana?",
  "Jam berapa air muara aman?",
];

function AssistantIllustration() {
  return (
    <svg
      viewBox="0 0 260 140"
      className="h-24 w-full"
      role="img"
      aria-label="Ilustrasi asisten digital JalaNusa"
    >
      <defs>
        <linearGradient id="assistant-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#bfdbfe" />
          <stop offset=".55" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#1f3c8f" />
        </linearGradient>
      </defs>
      <circle cx="31" cy="34" r="2" fill="#ffe879" />
      <circle cx="219" cy="24" r="3" fill="#ffe879" />
      <circle cx="235" cy="82" r="2" fill="#fff" />
      <path d="M0 112 Q54 82 111 108 T220 105 T280 94 V140 H0Z" fill="#1e40af" opacity=".6" />
      <path d="M0 124 Q58 98 115 122 T223 118 T280 108 V140 H0Z" fill="#2563eb" opacity=".55" />
      <path d="M56 121 65 93 85 81 169 81 192 95 205 124Z" fill="url(#assistant-body)" stroke="#e0f2fe" strokeWidth="3" />
      <path d="M76 50 Q77 26 130 24 Q184 26 185 52 L180 94 Q172 106 130 107 Q87 106 79 94Z" fill="url(#assistant-body)" stroke="#e0f2fe" strokeWidth="4" />
      <path d="M98 57 Q130 43 164 57 L165 82 Q130 94 96 82Z" fill="#0e1636" stroke="#bae6fd" strokeWidth="3" />
      <circle cx="114" cy="69" r="5" fill="#ff9e44" />
      <circle cx="148" cy="69" r="5" fill="#ff9e44" />
      <path d="M115 86 Q130 94 147 86" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
      <path d="M130 24 V14" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
      <circle cx="130" cy="11" r="5.5" fill="#ff6d00" stroke="#fff3c4" strokeWidth="2" />
      <path d="M56 80 39 94 46 108 68 101 M203 79 222 91 214 107 192 101" fill="none" stroke="#bfdbfe" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m222 44 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffe879" />
      <path d="m40 36 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe879" />
    </svg>
  );
}

export default function AssistantCard({
  evaluations,
  activeZoneId,
  stormMode,
  onSpeakText,
}: AssistantCardProps) {
  const [query, setQuery] = useState("");
  const [lastQuestion, setLastQuestion] = useState("Hari ini aman berangkat?");
  const [customReply, setCustomReply] = useState<string | null>(null);

  const safeZones = evaluations
    .filter((item) => item.result.waveStatus === "aman")
    .sort((a, b) => b.result.netProfit - a.result.netProfit);
  const best = safeZones[0] ?? evaluations[0];
  const selected =
    evaluations.find((item) => item.zone.id === activeZoneId) ?? best;
  const dangerous = evaluations.find((item) => item.result.blockedByDanger);

  const buildReply = (question: string): string => {
    const lower = question.toLowerCase();

    if (lower.includes("muara") || lower.includes("pasang") || lower.includes("surut")) {
      return "Cek grafik Pasang Surut di bawah: berangkat saat air muara di atas 1,00 meter (mulai pukul 07:00 WIB ke atas atau sore 16:00+) supaya lunas kapal tidak kandas di gosong pasir.";
    }

    if (lower.includes("besar") || lower.includes("buruk") || lower.includes("ombak") || lower.includes("cuaca") || lower.includes("aman")) {
      return `${
        stormMode
          ? `Saat ini sedang simulasi ombak besar: hindari Zona C (${formatWave(
              dangerous?.result.waveM ?? 2.3,
            )}). Tujuan paling aman adalah ${best.zone.code} (${best.zone.name}) dengan ombak ${formatWave(
              best.result.waveM,
            )}.`
          : `Hari ini kondisi aman: ${best.zone.code} (${best.zone.name}) ombaknya tenang ${formatWave(
              best.result.waveM,
            )} dengan angin ${best.result.windKnot} knot.${
              dangerous
                ? ` Zona ${dangerous.zone.id} (${formatWave(dangerous.result.waveM)}) sebaiknya dihindari.`
                : ""
            }`
      }`;
    }

    if (lower.includes("untung") || lower.includes("ikan") || lower.includes("profit") || lower.includes("hitung")) {
      return `Untuk kapal kita sekarang, target paling untung adalah ${best.zone.code} (${best.zone.fish.join(
        " & ",
      )}). Hasil kotor sekitar ${formatRupiah(
        best.result.grossIncome,
      )}, sesudah potong solar & es untung bersih sekitar ${formatRupiah(best.result.netProfit)}.`;
    }

    return `${selected.zone.code} (${selected.zone.name}) saat ini ${
      selected.result.blockedByDanger
        ? `diblokir karena ombak ${formatWave(selected.result.waveM)}. Disarankan pindah ke ${best.zone.code}.`
        : `punya ombak ${formatWave(selected.result.waveM)}, target ${selected.zone.fish.join(
            " & ",
          )}, dan estimasi bersih ${formatRupiah(selected.result.netProfit)}.`
    }`;
  };

  // Jawaban selalu sinkron dengan tombol tanya atau ketikan terakhir
  const activeReply = customReply ?? buildReply(lastQuestion);

  const handleAsk = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLastQuestion(trimmed);
    setCustomReply(buildReply(trimmed));
    setQuery("");
  };

  const submitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleAsk(query);
  };

  return (
    <section
      aria-label="Asisten JalaNusa"
      className="relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-navy-800/40 bg-linear-to-b from-[#2347a8] via-[#17327a] to-[#0e1e4f] p-4 text-white shadow-[0_6px_18px_rgba(14,22,54,0.18)]"
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-16 h-24 bg-[radial-gradient(ellipse_at_bottom,rgba(255,109,0,0.22),transparent_70%)]" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Bot className="size-5 text-sky-200" aria-hidden="true" />
          <h2 className="text-base font-extrabold">Tanya Asisten JalaNusa</h2>
        </div>
        <Sparkles className="size-4 text-amber-300" aria-hidden="true" />
      </div>
      <p className="relative z-10 mt-0.5 text-xs text-sky-100/85">
        Tidak perlu ngetik — ketuk saja pertanyaan di bawah ini.
      </p>

      <div className="relative z-10 my-1">
        <AssistantIllustration />
      </div>

      {/* Tombol Pertanyaan Siap Ketuk */}
      <div className="relative z-10 mb-3 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-1">
        {QUICK_PROMPTS.map((prompt) => {
          const active = lastQuestion === prompt;
          return (
            <button
              key={prompt}
              type="button"
              onClick={() => handleAsk(prompt)}
              className={`flex min-h-9.5 items-center gap-2 rounded-xl border px-3 py-1.5 text-left text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-300 ${
                active
                  ? "border-amber-300/70 bg-white/20 text-white"
                  : "border-white/15 bg-white/10 text-sky-50 hover:bg-white/20"
              }`}
            >
              <ChevronRight className="size-3.5 shrink-0 text-[#ff9e44]" aria-hidden="true" />
              <span className="flex-1">{prompt}</span>
            </button>
          );
        })}
      </div>

      {/* Jawaban Bahasa Sederhana + Tombol Bacakan */}
      <div
        role="status"
        className="relative z-10 mb-3 rounded-xl border border-emerald-300/35 bg-emerald-950/60 p-3 text-xs leading-relaxed text-emerald-50"
      >
        <p>{activeReply}</p>
        <button
          type="button"
          onClick={() => onSpeakText(activeReply)}
          className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-white/25"
        >
          <Volume2 className="size-3.5" aria-hidden="true" />
          Bacakan Jawaban
        </button>
      </div>

      {/* Input Bebas Opsional */}
      <form
        onSubmit={submitQuestion}
        className="relative z-10 mt-auto flex items-center gap-1.5 rounded-xl border border-white/25 bg-navy-950/70 p-1"
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder="Atau ketik pertanyaan lain…"
          aria-label="Ketik pertanyaan ke asisten JalaNusa"
          className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-white outline-none placeholder:text-sky-200/65"
        />
        <button
          type="submit"
          aria-label="Kirim pertanyaan"
          disabled={!query.trim()}
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ff6d00] text-[#0e1636] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-45"
        >
          <Send className="size-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
