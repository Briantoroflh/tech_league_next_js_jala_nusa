import { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl border border-navy-100/90 bg-white p-4 shadow-[0_2px_10px_rgba(19,36,90,0.04)] ${className}`}
    >
      {children}
    </section>
  );
}

export function CardTitle({ icon, children, aside }: { icon: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center gap-2">
      <span className="shrink-0 text-navy-700">{icon}</span>
      <h2 className="text-base font-extrabold leading-tight text-ink">{children}</h2>
      {aside && <div className="ml-auto">{aside}</div>}
    </div>
  );
}
