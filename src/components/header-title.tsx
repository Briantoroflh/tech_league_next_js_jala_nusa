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
    <div className="flex w-full min-w-0 basis-full items-center gap-3 sm:w-auto sm:basis-auto sm:flex-1">
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-navy-950/35 p-1.5 text-amber-200 shadow-inner backdrop-blur-xs sm:h-12 sm:w-12"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="text-lg font-extrabold leading-tight tracking-tight drop-shadow-xs sm:truncate sm:text-2xl">
          {title}
        </h1>
        <p className="mt-0.5 text-xs leading-snug text-sky-100/95 drop-shadow-xs sm:truncate sm:text-sm">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
