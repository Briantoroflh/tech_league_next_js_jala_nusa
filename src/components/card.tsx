import { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardTitle({ icon, children, aside }: { icon: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="shrink-0 text-navy-700">{icon}</span>
        <h2 className="text-lg font-extrabold leading-tight text-slate-900">{children}</h2>
      </div>
      {aside && <div className="flex shrink-0 flex-wrap items-center gap-1.5">{aside}</div>}
    </div>
  );
}
