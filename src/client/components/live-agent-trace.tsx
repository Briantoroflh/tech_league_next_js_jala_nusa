"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Hand,
  Loader2,
} from "lucide-react";

export type TraceStepStatus =
  | "idle"
  | "processing"
  | "done"
  | "waiting_hitl"
  | "alarm";

export interface TraceStepItem {
  id: string;
  toolName: string;
  title: string;
  detail: string;
  status: TraceStepStatus;
  timestamp?: string;
}

const STATUS_BADGE: Record<
  TraceStepStatus,
  { label: string; className: string }
> = {
  idle: {
    label: "Belum mulai",
    className: "bg-slate-100 text-slate-500",
  },
  processing: {
    label: "Sedang dicek",
    className: "bg-navy-50 text-navy-700",
  },
  done: {
    label: "Selesai",
    className: "bg-safe-50 text-safe-700",
  },
  waiting_hitl: {
    label: "Tunggu Izin Anda",
    className: "bg-warn-50 text-amber-800",
  },
  alarm: {
    label: "Perlu Dicek",
    className: "bg-danger-50 text-danger-500",
  },
};

function StatusIcon({ status }: { status: TraceStepStatus }) {
  if (status === "done") {
    return <CheckCircle2 className="size-4 text-safe-700" aria-hidden />;
  }
  if (status === "processing") {
    return <Loader2 className="size-4 animate-spin text-navy-700" aria-hidden />;
  }
  if (status === "waiting_hitl") {
    return <Hand className="size-4 text-amber-700" aria-hidden />;
  }
  if (status === "alarm") {
    return <AlertTriangle className="size-4 text-danger-500" aria-hidden />;
  }
  return <Clock className="size-4 text-slate-400" aria-hidden />;
}

export function LiveAgentTrace({
  steps,
  title = "Langkah Pengecekan Otomatis",
  subtitle = "Sistem memeriksa harga ikan, ombak, dan untung sebelum minta izin Anda",
}: {
  steps: TraceStepItem[];
  title?: string;
  subtitle?: string;
}) {
  const [showTech, setShowTech] = useState(false);

  return (
    <section
      aria-labelledby="trace-title"
      className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm shadow-slate-900/5 sm:p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
            <Bot className="size-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 id="trace-title" className="text-sm font-extrabold text-slate-900">
              {title}
            </h2>
            <p className="text-xs leading-snug text-slate-500">{subtitle}</p>
          </div>
        </div>
      </div>

      <ol className="mt-4 space-y-2.5">
        {steps.map((step, i) => {
          const badge = STATUS_BADGE[step.status];
          const isMuted = step.status === "idle";
          return (
            <li
              key={step.id}
              className={`relative rounded-2xl border p-3 transition ${
                step.status === "alarm"
                  ? "border-danger-500/40 bg-danger-50/40"
                  : step.status === "waiting_hitl"
                    ? "border-amber-300 bg-warn-50/50"
                    : step.status === "processing"
                      ? "border-navy-200 bg-navy-50/40"
                      : "border-slate-100 bg-slate-50/60"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <span className="mt-0.5 shrink-0">
                    <StatusIcon status={step.status} />
                  </span>
                  <span
                    className={`text-xs font-extrabold leading-snug ${
                      isMuted ? "text-slate-400" : "text-slate-900"
                    }`}
                  >
                    {i + 1}. {step.title}
                  </span>
                </div>

                <span
                  className={`inline-flex shrink-0 whitespace-nowrap items-center rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>

              <p
                className={`mt-1.5 pl-6 text-xs leading-relaxed ${
                  isMuted ? "text-slate-400" : "text-slate-600"
                }`}
              >
                {step.detail}
              </p>

              {(showTech || step.timestamp) && (
                <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 pl-6">
                  {showTech ? (
                    <code className="break-all rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-700">
                      {step.toolName}
                    </code>
                  ) : (
                    <span />
                  )}
                  {step.timestamp && (
                    <span className="text-[10.5px] font-medium tabular-nums text-slate-400">
                      {step.timestamp}
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <button
        type="button"
        onClick={() => setShowTech((v) => !v)}
        aria-expanded={showTech}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[11px] font-bold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <span>{showTech ? "Sembunyikan rincian teknis" : "Lihat rincian teknis sistem"}</span>
        <ChevronDown
          className={`size-3.5 transition-transform ${showTech ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>
    </section>
  );
}
