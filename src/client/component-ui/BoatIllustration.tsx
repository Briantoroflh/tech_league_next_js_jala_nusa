"use client";

import { useOptionalWorkspaceTime } from "@/client/component-client/WorkspaceTimeProvider";

export default function BoatIllustration({
  className = "h-43 w-full",
  alt = "Kapal nelayan berlayar di laut",
}: {
  className?: string;
  alt?: string;
}) {
  const timeCtx = useOptionalWorkspaceTime();
  const phase = timeCtx?.phase ?? "pagi";
  const isNight = phase === "malam";
  const isSunset = phase === "sore";

  return (
    <div className={`overflow-hidden rounded-xl ${isNight ? "bg-[#0e1a40]" : "bg-sky-200"} ${className}`}>
      <svg
        viewBox="0 0 320 280"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={alt}
      >
        <defs>
          <linearGradient id="boat-scene-sky" x1="0" y1="0" x2="0" y2="1">
            {isNight ? (
              <>
                <stop offset="0" stopColor="#09122c" />
                <stop offset=".58" stopColor="#172b5e" />
                <stop offset="1" stopColor="#263c78" />
              </>
            ) : isSunset ? (
              <>
                <stop offset="0" stopColor="#3b3f7d" />
                <stop offset=".55" stopColor="#d96b6b" />
                <stop offset="1" stopColor="#ff9b54" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#5fa4e6" />
                <stop offset=".56" stopColor="#f9d1a5" />
                <stop offset="1" stopColor="#f6a66f" />
              </>
            )}
          </linearGradient>
          <linearGradient id="boat-scene-water" x1="0" y1="0" x2="0" y2="1">
            {isNight ? (
              <>
                <stop offset="0" stopColor="#142b5e" />
                <stop offset="1" stopColor="#081330" />
              </>
            ) : (
              <>
                <stop offset="0" stopColor="#257b9b" />
                <stop offset="1" stopColor="#073d69" />
              </>
            )}
          </linearGradient>
        </defs>

        <rect width="320" height="190" fill="url(#boat-scene-sky)" />

        {isNight ? (
          <>
            <g fill="#f1f5f9">
              <circle cx="48" cy="36" r="1.6" opacity="0.8" />
              <circle cx="96" cy="54" r="1.3" opacity="0.65" />
              <circle cx="152" cy="28" r="1.7" opacity="0.85" />
              <circle cx="204" cy="48" r="1.2" opacity="0.7" />
              <circle cx="282" cy="34" r="1.5" opacity="0.75" />
            </g>
            <circle cx="238" cy="76" r="34" fill="#93c5fd" opacity="0.16" />
            <circle cx="238" cy="76" r="22" fill="#f1f5f9" />
            <circle cx="231" cy="71" r="4" fill="#cbd5e1" opacity="0.45" />
            <circle cx="244" cy="83" r="5" fill="#cbd5e1" opacity="0.35" />
          </>
        ) : (
          <>
            <circle cx="238" cy="88" r="44" fill={isSunset ? "#fb7185" : "#fde68a"} opacity="0.28" />
            <circle cx="238" cy="88" r="32" fill={isSunset ? "#ffd166" : "#fff2bd"} opacity="0.92" />
          </>
        )}

        <path d="M0 152 Q64 134 121 150 T240 148 T320 145 V280 H0Z" fill="url(#boat-scene-water)" />
        <path d="M0 174 Q45 161 89 174 T177 174 T267 169 T360 176" fill="none" stroke="#a6d8dd" strokeOpacity={isNight ? ".28" : ".62"} strokeWidth="4" />
        <path d="M0 213 Q50 198 102 214 T208 212 T320 209" fill="none" stroke="#8ac4d0" strokeOpacity={isNight ? ".2" : ".45"} strokeWidth="3" />
        <path d="M0 247 Q54 232 110 247 T222 247 T340 240" fill="none" stroke="#5aa2b8" strokeOpacity={isNight ? ".22" : ".5"} strokeWidth="3" />
        <path d="M46 162 Q156 176 270 157 L245 196 Q153 216 70 188Z" fill="#062c4b" />
        <path d="M60 164 Q159 177 260 160 L242 181 Q153 194 74 178Z" fill={isNight ? "#c2410c" : "#e75838"} />
        <path d="M86 132 H207 L237 159 H73Z" fill={isNight ? "#cbd5e1" : "#f3f5ed"} />
        <path d="M104 108 H180 V132 H95Z" fill={isNight ? "#e2e8f0" : "#f8faf8"} />
        <path d="M116 95 H153 V108 H108Z" fill={isNight ? "#e2e8f0" : "#f8faf8"} />
        <path d="M130 72 V95 M157 82 V108 M199 101 V132" stroke="#243f55" strokeWidth="3" />
        <path
          d="M94 118 H110 V129 H94Z M122 118 H140 V129 H122Z M153 118 H171 V129 H153Z M185 140 H204 V152 H185Z"
          fill={isNight ? "#fde047" : "#4a8ba4"}
        />
        <path d="M117 95 H153" stroke="#ef7148" strokeWidth="4" />
        <path d="M130 73 L145 83 L130 83Z" fill="#f8faf8" />
        {isNight && <circle cx="157" cy="82" r="5" fill="#fef08a" opacity="0.85" />}
        <path d="M30 226 Q67 219 101 225 M216 232 Q255 221 291 229" fill="none" stroke="#d0e9e5" strokeOpacity={isNight ? ".25" : ".55"} strokeWidth="2" />
      </svg>
    </div>
  );
}
