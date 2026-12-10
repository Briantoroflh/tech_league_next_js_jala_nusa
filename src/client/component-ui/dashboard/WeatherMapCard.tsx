import Link from "next/link";
import {
  CloudSun,
  Layers3,
  MapPin,
  RefreshCw,
  Waves,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

function WeatherMap() {
  return (
    <div className="relative min-h-51.25 flex-1 overflow-hidden rounded-lg border border-blue-100 bg-[#1678a1]">
      <svg
        viewBox="0 0 900 440"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label="Peta cuaca laut dengan zona aman, waspada, dan bahaya"
      >
        <defs>
          <linearGradient id="dashboard-water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#237f9f" />
            <stop offset="1" stopColor="#086185" />
          </linearGradient>
        </defs>
        <rect width="900" height="440" fill="url(#dashboard-water)" />
        <path d="M0 0 H240 L204 48 230 96 190 139 214 187 170 228 198 273 151 316 179 360 130 440 H0Z" fill="#315c3f" />
        <path d="M0 0 H145 L126 54 154 94 119 141 148 190 102 233 132 281 90 327 111 374 65 440 H0Z" fill="#42734b" />
        <path d="M0 28 45 45 62 80 95 92 87 129 126 145 116 177 155 193" fill="none" stroke="#d4c88e" strokeWidth="4" opacity=".8" />
        <path d="M22 248 69 227 91 253 120 248 139 283 170 274" fill="none" stroke="#d1bd7f" strokeWidth="3" opacity=".7" />
        <path d="M202 0 C302 28 290 68 350 94 S428 127 448 184 468 270 425 330 367 394 410 440 H900 V0Z" fill="#18a957" opacity=".86" />
        <path d="M506 0 H900 V440 H423 C485 387 521 333 514 269 S481 156 523 98Z" fill="#e6a83d" opacity=".88" />
        <path d="M704 0 H900 V440 H640 C695 393 735 346 728 291 S687 188 730 128Z" fill="#e8793c" opacity=".78" />
        <path d="M247 20 C332 69 326 130 374 169 S427 224 393 281 352 341 392 405" fill="none" stroke="#bbd8c8" strokeWidth="3" opacity=".55" />
        <path d="M293 0 C367 45 379 84 419 112 M433 27 C475 71 463 114 507 145 M494 296 C541 326 559 363 548 414" fill="none" stroke="#d2dfd4" strokeWidth="2" opacity=".45" />
        <circle cx="425" cy="235" r="105" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="8 8" opacity=".9" />
        <circle cx="425" cy="235" r="9" fill="#fff" />
        <circle cx="425" cy="235" r="4" fill="#1685d0" />
        <path d="M420 206 425 226 430 206Z" fill="#fff" />
        <circle cx="355" cy="272" r="17" fill="#087bd1" stroke="#fff" strokeWidth="3" />
        <path d="M355 263v16M350 268h10M351 279l4-3 4 3" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 392 65 370 87 379 119 352 144 366" fill="none" stroke="#e1cf9e" strokeWidth="2" opacity=".65" />
      </svg>

      <div className="absolute left-[43%] top-[15%] rounded-md bg-white px-2.5 py-1.5 text-[10px] leading-tight text-ink shadow-lg">
        <span className="block font-bold">Zona B</span>
        Ombak: 0,7 m · Angin: 8 knot
        <MapPin size={12} className="absolute -bottom-2 left-1/2 fill-white text-white" />
      </div>
      <div className="absolute left-2 top-2 flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white shadow">
        <span className="grid h-7 w-7 place-items-center border-b border-line text-sm font-bold text-ink">+</span>
        <span className="grid h-7 w-7 place-items-center border-b border-line text-sm font-bold text-ink">−</span>
        <span className="grid h-7 w-7 place-items-center text-blue-700"><Layers3 size={15} /></span>
      </div>
      <span className="absolute bottom-2 left-2 rounded bg-white/85 px-1.5 py-0.5 text-[8px] font-semibold text-slate-700">
        10 km
      </span>
      <span className="absolute bottom-2 left-[38%] rounded-full bg-[#1a344c]/70 px-2 py-1 text-[8px] font-semibold text-white">
        Dermaga
      </span>
    </div>
  );
}

const weatherLevels = [
  { title: "Aman", range: "< 1,2 m", dot: "bg-emerald-500" },
  { title: "Waspada", range: "1,2 – 1,8 m", dot: "bg-amber-400" },
  { title: "Bahaya", range: "> 1,8 m", dot: "bg-rose-500" },
];

export default function WeatherMapCard() {
  return (
    <Card className="flex min-w-0 flex-col">
      <CardTitle
        icon={<CloudSun size={21} />}
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-800">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Data Real-Time
          </span>
        }
      >
        Peta Cuaca Laut
      </CardTitle>

      <div className="mb-2 flex items-center justify-end gap-1.5 text-[9px] font-semibold text-ocean-dark">
        Update: 07:40 WIB <RefreshCw size={13} />
      </div>

      <div className="flex min-h-51.25 flex-1 gap-2">
        <WeatherMap />
        <div className="flex w-22 shrink-0 flex-col justify-center gap-3 sm:w-25.5">
          {weatherLevels.map(({ title, range, dot }) => (
            <div key={title} className="flex items-start gap-2">
              <span className={`mt-0.5 h-3 w-3 shrink-0 rounded-full ${dot}`} />
              <p className="text-[10px] font-bold leading-tight text-ink">
                {title}
                <span className="mt-0.5 block font-normal text-muted">{range}</span>
              </p>
            </div>
          ))}
          <Link
            href="/planner"
            className="mt-1 flex items-center justify-center gap-1 rounded-md border border-violet-200 bg-violet-50 px-1.5 py-1.5 text-[9px] font-bold text-violet-800 transition hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
          >
            Lihat Detail <Waves size={12} />
          </Link>
        </div>
      </div>
    </Card>
  );
}
