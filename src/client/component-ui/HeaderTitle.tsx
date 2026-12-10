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
        className="flex h-11 w-11 shrink-0 items-center justify-center text-amber-200"
        aria-hidden="true"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold leading-tight sm:text-2xl">
          {title}
        </h1>
        <p className="text-xs leading-snug text-blue-50/90 sm:text-sm">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
