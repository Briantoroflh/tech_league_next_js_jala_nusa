"use client";

import { FormEvent, useState } from "react";
import { Bot, ChevronRight, Send, Sparkles } from "lucide-react";

const prompts = [
  "Cari lokasi terbaik hari ini",
  "Cek kondisi cuaca",
  "Hitung estimasi profit",
];

function AssistantIllustration() {
  return (
    <svg
      viewBox="0 0 260 160"
      className="h-28 w-full"
      role="img"
      aria-label="Ilustrasi asisten digital JalaNusa"
    >
      <defs>
        <linearGradient id="assistant-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a5e8ff" />
          <stop offset=".55" stopColor="#48a8f5" />
          <stop offset="1" stopColor="#2455b7" />
        </linearGradient>
      </defs>
      <circle cx="31" cy="36" r="2" fill="#ffe879" />
      <circle cx="219" cy="27" r="3" fill="#ffe879" />
      <circle cx="235" cy="87" r="2" fill="#fff" />
      <path d="M0 126 Q54 91 111 120 T220 117 T280 104 V160 H0Z" fill="#4338ca" opacity=".8" />
      <path d="M0 139 Q58 108 115 136 T223 132 T280 120 V160 H0Z" fill="#2563eb" opacity=".82" />
      <path d="M56 133 65 103 85 91 169 91 192 105 205 136Z" fill="url(#assistant-body)" stroke="#d9f6ff" strokeWidth="3" />
      <path d="M76 58 Q77 34 130 32 Q184 34 185 60 L180 104 Q172 117 130 118 Q87 117 79 104Z" fill="url(#assistant-body)" stroke="#d9f6ff" strokeWidth="4" />
      <path d="M98 65 Q130 51 164 65 L165 91 Q130 104 96 91Z" fill="#082b56" stroke="#bcecff" strokeWidth="3" />
      <circle cx="114" cy="78" r="5" fill="#38dcff" />
      <circle cx="148" cy="78" r="5" fill="#38dcff" />
      <path d="M115 96 Q130 104 147 96" fill="none" stroke="#5fe4ff" strokeWidth="3" strokeLinecap="round" />
      <path d="M130 32 V20" stroke="#d9f6ff" strokeWidth="4" strokeLinecap="round" />
      <circle cx="130" cy="16" r="6" fill="#fbbf24" stroke="#fff2b0" strokeWidth="2" />
      <path d="M56 88 39 103 46 118 68 111 M203 87 222 100 214 117 192 111" fill="none" stroke="#a5e8ff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m222 50 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffe879" />
      <path d="m40 42 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffe879" />
      <path d="M92 120 84 141 M166 120 176 141" stroke="#d9f6ff" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

export default function AssistantCard() {
  const [query, setQuery] = useState("");
  const [reply, setReply] = useState("");

  const submitQuestion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) return;

    setReply("Asisten AI belum terhubung. Gunakan Peta Cuaca Laut untuk kondisi terkini.");
    setQuery("");
  };

  return (
    <section className="relative flex min-h-70 min-w-0 flex-col overflow-hidden rounded-xl border border-blue-950 bg-linear-to-b from-[#0a2b59] via-[#122d77] to-[#0b2752] p-3 text-white shadow-[0_3px_14px_rgba(12,35,75,.22)]">
      <div className="pointer-events-none absolute inset-x-0 bottom-20 h-24 bg-[radial-gradient(ellipse_at_bottom,rgba(112,67,255,.55),transparent_68%)]" />
      <div className="relative z-10 flex items-center gap-2">
        <Bot size={19} className="text-sky-300" />
        <h2 className="text-sm font-extrabold">AI Assistant JalaNusa</h2>
        <Sparkles size={14} className="text-amber-300" />
      </div>
      <p className="relative z-10 mt-1 text-[10px] text-blue-100/80">
        Butuh bantuan? Saya siap membantu.
      </p>

      <div className="relative z-10 my-1">
        <AssistantIllustration />
      </div>

      <div className="relative z-10 mb-2 flex flex-col gap-1">
        {prompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              setQuery(prompt);
              setReply("");
            }}
            className="flex items-center gap-1.5 rounded-full border border-blue-200/10 bg-blue-950/30 px-2 py-1 text-left text-[9px] text-blue-50 transition hover:bg-blue-800/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-300"
          >
            <ChevronRight size={11} className="shrink-0 text-sky-300" />
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={submitQuestion}
        className="relative z-10 mt-auto flex items-center gap-1 rounded-lg border border-blue-200/20 bg-blue-950/60 p-1"
      >
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setReply("");
          }}
          placeholder="Tanyakan sesuatu..."
          aria-label="Tanyakan sesuatu kepada AI Assistant"
          className="min-w-0 flex-1 bg-transparent px-2 py-1 text-[10px] text-white outline-none placeholder:text-blue-100/60"
        />
        <button
          type="submit"
          aria-label="Kirim pertanyaan"
          disabled={!query.trim()}
          className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-blue-600 text-white transition hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </form>

      {reply && (
        <p role="status" className="relative z-10 mt-1 text-[9px] leading-tight text-blue-100">
          {reply}
        </p>
      )}
    </section>
  );
}
