"use client";

import { FormEvent, useState } from "react";
import { Bot, Send, Sparkles, Volume2 } from "lucide-react";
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
      return "Usahakan lewat muara saat air di atas 1,00 m (mulai 07:00 WIB ke atas) agar kapal tidak kandas. Anda bisa cek langsung di grafik Pasang Surut bawah.";
    }

    if (lower.includes("besar") || lower.includes("buruk") || lower.includes("ombak") || lower.includes("cuaca") || lower.includes("aman")) {
      return `${
        stormMode
          ? `Cuaca kasar aktif: hindari Zona C (${formatWave(
              dangerous?.result.waveM ?? 2.3,
            )}). Pilihan teraman adalah ${best.zone.code} (${best.zone.name}) dengan ombak ${formatWave(
              best.result.waveM,
            )}.`
          : `Kondisi hari ini aman: ${best.zone.code} (${best.zone.name}) ombaknya tenang ${formatWave(
              best.result.waveM,
            )} dengan angin ${best.result.windKnot} knot.${
              dangerous
                ? ` Hindari Zona ${dangerous.zone.id} (${formatWave(dangerous.result.waveM)}).`
                : ""
            }`
      }`;
    }

    if (lower.includes("untung") || lower.includes("ikan") || lower.includes("profit") || lower.includes("hitung")) {
      return `Target terbaik hari ini: ${best.zone.code} (${best.zone.fish.join(
        " & ",
      )}). Kotor ${formatRupiah(best.result.grossIncome)}, bersih sekitar ${formatRupiah(
        best.result.netProfit,
      )} sesudah potong solar dan es.`;
    }

    return `${selected.zone.code} (${selected.zone.name}) ${
      selected.result.blockedByDanger
        ? `diblokir karena ombak ${formatWave(selected.result.waveM)}. Pindah ke ${best.zone.code}.`
        : `ombaknya ${formatWave(selected.result.waveM)}, target ${selected.zone.fish.join(
            " & ",
          )}, untung bersih ${formatRupiah(selected.result.netProfit)}.`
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
      aria-label="Asisten JalaNusa"
      className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-navy-800/35 bg-linear-to-b from-[#21429c] via-[#162f73] to-[#0e1d4a] p-4 text-white shadow-[0_6px_18px_rgba(14,22,54,0.16)]"
    >
      <div>
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 text-amber-300 ring-1 ring-white/20">
            <Bot className="size-5.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h2 className="text-sm font-extrabold sm:text-base">Tanya Asisten JalaNusa</h2>
              <Sparkles className="size-3.5 text-amber-300" aria-hidden="true" />
            </div>
            <p className="text-[11px] text-sky-100/80">
              Ketuk pertanyaan di bawah tanpa perlu mengetik.
            </p>
          </div>
        </div>

        {/* 2x2 Grid Tombol Pertanyaan Ringkas */}
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {QUICK_PROMPTS.map((item) => {
            const active = lastQuestion === item.query;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleAsk(item.query)}
                className={`min-h-9.5 rounded-xl border px-2.5 py-1.5 text-left text-[11.5px] font-bold leading-snug transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-300 ${
                  active
                    ? "border-amber-300 bg-white/20 text-white"
                    : "border-white/15 bg-white/10 text-sky-50 hover:bg-white/20"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Kotak Jawaban Bahasa Sederhana */}
        <div
          role="status"
          className="mt-3 rounded-xl border border-emerald-300/30 bg-emerald-950/55 p-3 text-xs leading-relaxed text-emerald-50"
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
      </div>

      {/* Kotak Ketik Opsional */}
      <form
        onSubmit={submitQuestion}
        className="flex items-center gap-1.5 rounded-xl border border-white/20 bg-navy-950/65 p-1"
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Atau ketik pertanyaan lain…"
          aria-label="Ketik pertanyaan ke asisten JalaNusa"
          className="min-w-0 flex-1 bg-transparent px-2.5 py-1.5 text-xs text-white outline-none placeholder:text-sky-200/60"
        />
        <button
          type="submit"
          aria-label="Kirim pertanyaan"
          disabled={!query.trim()}
          className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ff6d00] text-[#0e1636] transition hover:brightness-105 disabled:opacity-45"
        >
          <Send className="size-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
