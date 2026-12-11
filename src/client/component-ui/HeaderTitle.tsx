import type { ReactNode } from "react";

export default function HeaderTitle({
  icon,
  title,
  subtitle,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-navy-950/35 p-1.5 text-amber-200 shadow-inner backdrop-blur-xs"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="truncate text-lg font-extrabold leading-tight tracking-tight drop-shadow-xs sm:text-2xl">
          {title}
        </h1>
        <p className="truncate text-xs leading-snug text-sky-100/95 drop-shadow-xs sm:text-sm">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
