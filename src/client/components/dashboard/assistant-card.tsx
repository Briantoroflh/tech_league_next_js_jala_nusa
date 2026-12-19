"use client";

import { FormEvent, useState } from "react";
import { Bot, ChevronRight, Send, Sparkles } from "lucide-react";
import { ZONES, profit, rupiah } from "@/client/lib/data";

const prompts = [
  "Cari lokasi terbaik hari ini",
  "Cek kondisi cuaca",
  "Hitung estimasi profit",
];

function buildAssistantReply(question: string): string {
  const lower = question.toLowerCase();
  const safeSorted = ZONES.filter((z) => !z.avoided).sort((a, b) => profit(b) - profit(a));
  const best = safeSorted[0] ?? ZONES[0];
  const danger = ZONES.find((z) => z.avoided);

  if (lower.includes("cuaca") || lower.includes("ombak") || lower.includes("angin")) {
    return `Ombak Zona ${best.id} aman (${best.wave.toString().replace(".", ",")} m, angin ${best.wind} knot).${
      danger
        ? ` Zona ${danger.id} (${danger.wave.toString().replace(".", ",")} m) dihindari otomatis oleh AI.`
        : ""
    }`;
  }
  if (lower.includes("profit") || lower.includes("untung") || lower.includes("hitung")) {
    return `Estimasi Zona ${best.id}: kotor ${rupiah(best.gross)} − biaya ${rupiah(best.cost)} = bersih ${rupiah(profit(best))}.`;
  }
  if (lower.includes("lokasi") || lower.includes("zona") || lower.includes("ikan") || lower.includes("cari")) {
    return `Rekomendasi terbaik: Zona ${best.id} (${best.fish}) — ombak ${best.wave.toString().replace(".", ",")} m aman, potensi profit bersih ${rupiah(profit(best))}.`;
  }
  return `Saran JalaNusa: berangkat ke Zona ${best.id} (${best.fish}), ombak ${best.wave.toString().replace(".", ",")} m aman dengan estimasi untung bersih ${rupiah(profit(best))}.`;
}

function AssistantIllustration() {
  return (
    <svg
      viewBox="0 0 260 155"
      className="h-26 w-full"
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
      <circle cx="31" cy="36" r="2" fill="#ffe879" />
      <circle cx="219" cy="27" r="3" fill="#ffe879" />
      <circle cx="235" cy="87" r="2" fill="#fff" />
      <path d="M0 124 Q54 91 111 118 T220 115 T280 104 V155 H0Z" fill="#1e40af" opacity=".6" />
      <path d="M0 137 Q58 108 115 134 T223 130 T280 118 V155 H0Z" fill="#2563eb" opacity=".55" />
      <path d="M56 131 65 101 85 89 169 89 192 103 205 134Z" fill="url(#assistant-body)" stroke="#e0f2fe" strokeWidth="3" />
      <path d="M76 56 Q77 32 130 30 Q184 32 185 58 L180 102 Q172 115 130 116 Q87 115 79 102Z" fill="url(#assistant-body)" stroke="#e0f2fe" strokeWidth="4" />
      <path d="M98 63 Q130 49 164 63 L165 89 Q130 102 96 89Z" fill="#0e1636" stroke="#bae6fd" strokeWidth="3" />
      <circle cx="114" cy="76" r="5" fill="#ff9e44" />
      <circle cx="148" cy="76" r="5" fill="#ff9e44" />
      <path d="M115 94 Q130 102 147 94" fill="none" stroke="#93c5fd" strokeWidth="3" strokeLinecap="round" />
      <path d="M130 30 V18" stroke="#e0f2fe" strokeWidth="4" strokeLinecap="round" />
      <circle cx="130" cy="14" r="6" fill="#ff6d00" stroke="#fff3c4" strokeWidth="2" />
      <path d="M56 86 39 101 46 116 68 109 M203 85 222 98 214 115 192 109" fill="none" stroke="#bfdbfe" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m222 48 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffe879" />
      <path d="m40 40 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe879" />
      <path d="M92 118 84 139 M166 118 176 139" stroke="#e0f2fe" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export default function AssistantCard() {
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");

  const handleAsk = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setReply(buildAssistantReply(trimmed));
    setQuery("");
  };

  const submitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleAsk(query);
  };

  return (
    <section className="relative flex min-h-70 min-w-0 flex-col overflow-hidden rounded-2xl border border-navy-800/40 bg-linear-to-b from-[#2347a8] via-[#17327a] to-[#0e1e4f] p-3.5 text-white shadow-[0_6px_18px_rgba(14,22,54,0.18)]">
      <div className="pointer-events-none absolute inset-x-0 bottom-16 h-24 bg-[radial-gradient(ellipse_at_bottom,rgba(255,109,0,0.22),transparent_70%)]" />
      <div className="relative z-10 flex items-center gap-2">
        <Bot size={19} className="text-sky-200" />
        <h2 className="text-sm font-extrabold">AI Assistant JalaNusa</h2>
        <Sparkles size={14} className="text-amber-300" />
      </div>
      <p className="relative z-10 mt-0.5 text-[11px] text-sky-100/80">
        Tanya cepat cuaca, zona aman, atau hitung untung bersih.
      </p>

      <div className="relative z-10 my-1">
        <AssistantIllustration />
      </div>

      <div className="relative z-10 mb-2 flex flex-col gap-1">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => handleAsk(prompt)}
            className="flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-left text-[10px] font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-300"
          >
            <ChevronRight size={11} className="shrink-0 text-[#ff9e44]" />
            {prompt}
          </button>
        ))}
      </div>

      {reply && (
        <div
          role="status"
          className="relative z-10 mb-2 rounded-xl border border-emerald-300/30 bg-emerald-950/50 px-2.5 py-2 text-[10.5px] leading-snug text-emerald-100"
        >
          {reply}
        </div>
      )}

      <form
        onSubmit={submitQuestion}
        className="relative z-10 mt-auto flex items-center gap-1 rounded-xl border border-white/20 bg-navy-950/60 p-1"
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder="Tanyakan kondisi laut…"
          aria-label="Tanyakan sesuatu kepada AI Assistant"
          className="min-w-0 flex-1 bg-transparent px-2.5 py-1 text-[11px] text-white outline-none placeholder:text-sky-200/60"
        />
        <button
          type="submit"
          aria-label="Kirim pertanyaan"
          disabled={!query.trim()}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#ff6d00] text-[#0e1636] transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-45"
        >
          <Send size={13} />
        </button>
      </form>
    </section>
  );
}
