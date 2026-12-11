import type { DayPhase } from "@/client/component-client/WorkspaceTimeProvider";

/** Ikon celestial terilustrasi (Matahari Terbit, Siang, Senja, dan Bulan Malam). */
export function CelestialPhaseIcon({
  phase,
  className = "size-8",
}: {
  phase: DayPhase;
  className?: string;
}) {
  if (phase === "malam") {
    return (
      <svg
        viewBox="0 0 36 36"
        className={className}
        role="img"
        aria-label="Suasana malam dengan bulan dan bintang"
      >
        <defs>
          <radialGradient id="moon-badge" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#dbeafe" />
            <stop offset="100%" stopColor="#93c5fd" />
          </radialGradient>
        </defs>
        <circle cx="17" cy="18" r="12" fill="#93c5fd" opacity="0.22" />
        <path
          d="M22.5 8.5a9.8 9.8 0 1 0 5 16.4 8.2 8.2 0 0 1-5-16.4Z"
          fill="url(#moon-badge)"
          stroke="#e0f2fe"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <circle cx="27" cy="11" r="1.4" fill="#fde68a" />
        <path
          d="M28.5 16.5l.8 1.8 1.8.8-1.8.8-.8 1.8-.8-1.8-1.8-.8 1.8-.8Z"
          fill="#fef08a"
        />
        <circle cx="10" cy="9.5" r="1" fill="#e0f2fe" />
      </svg>
    );
  }

  if (phase === "sore") {
    return (
      <svg
        viewBox="0 0 36 36"
        className={className}
        role="img"
        aria-label="Suasana senja matahari terbenam"
      >
        <defs>
          <linearGradient id="sunset-disc" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="55%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#f43f5e" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="20" r="12" fill="#fb923c" opacity="0.25" />
        <path d="M9 22a9 9 0 0 1 18 0Z" fill="url(#sunset-disc)" />
        <path
          d="M6 23.5h24M9.5 27.5h17"
          stroke="#fed7aa"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M18 6v3M9.5 10.5l2 2M26.5 10.5l-2 2"
          stroke="#fde047"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (phase === "siang") {
    return (
      <svg
        viewBox="0 0 36 36"
        className={className}
        role="img"
        aria-label="Suasana siang cerah matahari bersinar"
      >
        <defs>
          <radialGradient id="noon-disc" cx="38%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#fffef2" />
            <stop offset="55%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#f59e0b" />
          </radialGradient>
        </defs>
        <circle cx="18" cy="18" r="13" fill="#fde047" opacity="0.24" />
        <g stroke="#fde68a" strokeWidth="2.1" strokeLinecap="round">
          <path d="M18 4.5V7M18 29v2.5M4.5 18H7M29 18h2.5M8.4 8.4l1.8 1.8M25.8 25.8l1.8 1.8M27.6 8.4l-1.8 1.8M10.2 25.8l-1.8 1.8" />
        </g>
        <circle cx="18" cy="18" r="7.5" fill="url(#noon-disc)" />
      </svg>
    );
  }

  // Pagi (matahari terbit di atas cakrawala laut)
  return (
    <svg
      viewBox="0 0 36 36"
      className={className}
      role="img"
      aria-label="Suasana pagi matahari terbit di laut"
    >
      <defs>
        <radialGradient id="sunrise-disc" cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#fffdf2" />
          <stop offset="60%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ff922b" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="20" r="12" fill="#fde68a" opacity="0.24" />
      <g stroke="#fde68a" strokeWidth="2" strokeLinecap="round">
        <path d="M18 6v3M10 10.5l2 2M26 10.5l-2 2M6.5 18H9M27 18h2.5" />
      </g>
      <path d="M10.5 22a7.5 7.5 0 0 1 15 0Z" fill="url(#sunrise-disc)" />
      <path
        d="M6 23.5h24"
        stroke="#fef08a"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M9.5 27.5q4.2-1.8 8.5 0t8.5 0"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
