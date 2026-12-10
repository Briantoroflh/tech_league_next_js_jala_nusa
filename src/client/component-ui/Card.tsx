import { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_rgba(15,36,56,0.07)] ${className}`}>
      {children}
    </section>
  );
}

export function CardTitle({ icon, children, aside }: { icon: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <span className="shrink-0 text-ocean-dark">{icon}</span>
      <h2 className="text-base font-extrabold leading-tight">{children}</h2>
      {aside && <div className="ml-auto">{aside}</div>}
    </div>
  );
}
