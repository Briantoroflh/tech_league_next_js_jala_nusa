"use client";

import { FormEvent, useState } from "react";
import { Bot, Send, Volume2 } from "lucide-react";
import type { ZoneSummaryItem } from "@/client/components/dashboard/dashboard-stats";
import {
  formatRupiah,
  formatWave,
  type DemoZone,
} from "@/client/lib/demo-data";

interface AssistantCardProps {
  evaluations: ZoneSummaryItem[];
  activeZoneId: DemoZone["id"];
  stormMode: boolean;
  onSpeakText: (text: string) => void;
}

const QUICK_PROMPTS = [
  { id: "aman", label: "Aman berangkat?", query: "Hari ini aman berangkat?" },
  { id: "untung", label: "Ikan paling untung?", query: "Ikan apa yang paling untung?" },
  { id: "ombak", label: "Kalau ombak besar?", query: "Kalau ombak besar ke mana?" },
  { id: "muara", label: "Jam air muara?", query: "Jam berapa air muara aman?" },
];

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
      return "Lewati muara saat ketinggian air di atas 1,00 meter (mulai sekitar pukul 07:00 WIB ke atas) supaya lunas kapal tidak kandas.";
    }

    if (lower.includes("besar") || lower.includes("buruk") || lower.includes("ombak") || lower.includes("cuaca") || lower.includes("aman")) {
      return `${
        stormMode
          ? `Cuaca kasar sedang aktif: hindari Zona C (${formatWave(
              dangerous?.result.waveM ?? 2.3,
            )}). Pilihan teraman saat ini adalah ${best.zone.code} (${best.zone.name}) dengan ombak ${formatWave(
              best.result.waveM,
            )}.`
          : `Hari ini laut aman: ${best.zone.code} (${best.zone.name}) ombaknya ${formatWave(
              best.result.waveM,
            )} dan angin ${best.result.windKnot} knot.${
              dangerous
                ? ` Zona ${dangerous.zone.id} (${formatWave(dangerous.result.waveM)}) sebaiknya dihindari.`
                : ""
            }`
      }`;
    }

    if (lower.includes("untung") || lower.includes("ikan") || lower.includes("profit") || lower.includes("hitung")) {
      return `Target paling menguntungkan hari ini ada di ${best.zone.code} (${best.zone.fish.join(
        " & ",
      )}). Kotor ${formatRupiah(best.result.grossIncome)}, untung bersih sekitar ${formatRupiah(
        best.result.netProfit,
      )} setelah solar & es.`;
    }

    return `${selected.zone.code} (${selected.zone.name}) ${
      selected.result.blockedByDanger
        ? `diblokir karena ombak ${formatWave(selected.result.waveM)}. Disarankan pindah ke ${best.zone.code}.`
        : `punya ombak ${formatWave(selected.result.waveM)}, ikan ${selected.zone.fish.join(
            " & ",
          )}, dan estimasi bersih ${formatRupiah(selected.result.netProfit)}.`
    }`;
  };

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
      aria-labelledby="assistant-card-title"
      className="flex min-w-0 flex-col gap-3 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-800 text-white shadow-xs">
            <Bot className="size-4.5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-navy-700">
              Asisten JalaNusa
            </p>
            <h2 id="assistant-card-title" className="text-base font-extrabold text-slate-900 sm:text-lg">
              Tanya Cepat Kondisi Laut
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSpeakText(activeReply)}
          aria-label="Dengar jawaban asisten"
          className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-2.5 py-1 text-xs font-bold text-navy-800 transition hover:bg-navy-100"
        >
          <Volume2 className="size-3.5 text-[#ff6d00]" aria-hidden="true" />
          <span>Dengar</span>
        </button>
      </div>

      {/* 2x2 Tombol Tanya Cepat */}
      <div className="grid grid-cols-2 gap-1.5">
        {QUICK_PROMPTS.map((item) => {
          const active = lastQuestion === item.query;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleAsk(item.query)}
              className={`min-h-9 rounded-xl border px-2.5 py-1.5 text-left text-xs font-semibold leading-snug transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-navy-700 ${
                active
                  ? "border-navy-700 bg-navy-50 font-bold text-navy-900"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Kotak Jawaban Nyaman Dibaca Tanpa Ruang Kosong */}
      <div
        key={lastQuestion}
        role="status"
        className="jn-anim-enter rounded-2xl border border-navy-100/90 bg-navy-50/55 px-3.5 py-3 text-[13px] leading-relaxed text-slate-800"
      >
        <p>{activeReply}</p>
      </div>

      {/* Input Bebas Opsional */}
      <form
        onSubmit={submitQuestion}
        className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-1 focus-within:border-navy-500 focus-within:bg-white"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ketik pertanyaan lain…"
          aria-label="Ketik pertanyaan ke asisten JalaNusa"
          className="min-w-0 flex-1 bg-transparent px-3 py-1.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 sm:text-sm"
        />
        <button
          type="submit"
          aria-label="Kirim pertanyaan"
          disabled={!query.trim()}
          className="grid size-8.5 shrink-0 place-items-center rounded-xl bg-[#ff6d00] text-[#0e1636] transition hover:brightness-105 disabled:opacity-40"
        >
          <Send className="size-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
