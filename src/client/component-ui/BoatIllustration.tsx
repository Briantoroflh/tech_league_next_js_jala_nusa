export default function BoatIllustration({
  className = "h-43 w-full",
  alt = "Kapal nelayan berlayar di laut",
}: {
  className?: string;
  alt?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-lg bg-sky-200 ${className}`}>
      <svg
        viewBox="0 0 320 280"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        role="img"
        aria-label={alt}
      >
        <defs>
          <linearGradient id="boat-scene-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#9ccbe0" />
            <stop offset=".56" stopColor="#f9d1a5" />
            <stop offset="1" stopColor="#f6a66f" />
          </linearGradient>
          <linearGradient id="boat-scene-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#257b9b" />
            <stop offset="1" stopColor="#073d69" />
          </linearGradient>
        </defs>
        <rect width="320" height="190" fill="url(#boat-scene-sky)" />
        <circle cx="238" cy="88" r="37" fill="#ffe7bd" opacity=".8" />
        <path d="M0 152 Q64 134 121 150 T240 148 T320 145 V280 H0Z" fill="url(#boat-scene-water)" />
        <path d="M0 174 Q45 161 89 174 T177 174 T267 169 T360 176" fill="none" stroke="#a6d8dd" strokeOpacity=".62" strokeWidth="4" />
        <path d="M0 213 Q50 198 102 214 T208 212 T320 209" fill="none" stroke="#8ac4d0" strokeOpacity=".45" strokeWidth="3" />
        <path d="M0 247 Q54 232 110 247 T222 247 T340 240" fill="none" stroke="#5aa2b8" strokeOpacity=".5" strokeWidth="3" />
        <path d="M46 162 Q156 176 270 157 L245 196 Q153 216 70 188Z" fill="#062c4b" />
        <path d="M60 164 Q159 177 260 160 L242 181 Q153 194 74 178Z" fill="#e75838" />
        <path d="M86 132 H207 L237 159 H73Z" fill="#f3f5ed" />
        <path d="M104 108 H180 V132 H95Z" fill="#f8faf8" />
        <path d="M116 95 H153 V108 H108Z" fill="#f8faf8" />
        <path d="M130 72 V95 M157 82 V108 M199 101 V132" stroke="#243f55" strokeWidth="3" />
        <path d="M94 118 H110 V129 H94Z M122 118 H140 V129 H122Z M153 118 H171 V129 H153Z M185 140 H204 V152 H185Z" fill="#4a8ba4" />
        <path d="M117 95 H153" stroke="#ef7148" strokeWidth="4" />
        <path d="M130 73 L145 83 L130 83Z" fill="#f8faf8" />
        <path d="M30 226 Q67 219 101 225 M216 232 Q255 221 291 229" fill="none" stroke="#d0e9e5" strokeOpacity=".55" strokeWidth="2" />
      </svg>
    </div>
  );
}
