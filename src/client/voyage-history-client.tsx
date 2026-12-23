"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Anchor,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ClipboardList,
  Coins,
  Fuel,
  History,
  Lightbulb,
  MapPin,
  Moon,
  RefreshCw,
  Search,
  Ship,
  Snowflake,
  Sunrise,
  Timer,
  TrendingUp,
  Waves,
  X,
} from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { Card, CardTitle } from "@/client/components/card";
import BoatIllustration from "@/client/components/boat-illustration";
import {
  fetchTripDetail,
  fetchTripInsights,
  fetchTripsList,
  type TripDetailData,
  type TripInsightItem,
  type TripInsightResponse,
  type TripListItem,
} from "@/client/lib/trips-api";
import { useWorkspaceTime } from "@/client/workspace-time-provider";

type VoyageStatus = "Selesai" | "Terlambat";

type Voyage = {
  id: string;
  status: VoyageStatus;
  vessel: string;
  captainName: string;
  date: string;
  daysAgo: number;
  departure: string;
  returnTime: string;
  zone: string;
  region: string;
  catch: string;
  profit: number;
  estimatedProfit: number;
  grossRevenue: number;
  distance: number;
  duration: string;
  fuel: number;
  fuelPricePerLiter: number;
  iceKg: number;
  icePricePerKg: number;
  returnDeviationMinutes: number;
  checkedInBy: string;
};

const DEFAULT_FUEL_PRICE = 6800;
const DEFAULT_ICE_PRICE = 1500;

const voyages: Voyage[] = [
  {
    id: "#JN-2026-041",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "9 Des 2026",
    daysAgo: 0,
    departure: "04:30",
    returnTime: "12:45",
    zone: "Zona B",
    region: "Teluk Timur",
    catch: "Tongkol & Cakalang",
    profit: 1280000,
    estimatedProfit: 1150000,
    grossRevenue: 1782000,
    distance: 32,
    duration: "8j 15m",
    fuel: 65,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 40,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -15,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
  {
    id: "#JN-2026-039",
    status: "Terlambat",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "3 Des 2026",
    daysAgo: 6,
    departure: "05:10",
    returnTime: "13:20",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri",
    profit: 850000,
    estimatedProfit: 960000,
    grossRevenue: 1303700,
    distance: 28,
    duration: "8j 10m",
    fuel: 59,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 35,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: 50,
    checkedInBy: "Petugas Dermaga (HITL)",
  },
  {
    id: "#JN-2026-038",
    status: "Selesai",
    vessel: "KM Sinar Laut",
    captainName: "Pak Rahmat",
    date: "1 Des 2026",
    daysAgo: 8,
    departure: "04:45",
    returnTime: "11:30",
    zone: "Zona A",
    region: "Teluk Timur",
    catch: "Kembung",
    profit: 1100000,
    estimatedProfit: 1020000,
    grossRevenue: 1498600,
    distance: 30,
    duration: "6j 45m",
    fuel: 52,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 30,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -10,
    checkedInBy: "Pak Rahmat (Nakhoda)",
  },
  {
    id: "#JN-2026-037",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "28 Nov 2026",
    daysAgo: 11,
    departure: "05:20",
    returnTime: "12:10",
    zone: "Zona B",
    region: "Laut Jawa",
    catch: "Cakalang",
    profit: 950000,
    estimatedProfit: 910000,
    grossRevenue: 1369000,
    distance: 26,
    duration: "6j 50m",
    fuel: 55,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 30,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -20,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
  {
    id: "#JN-2026-036",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "25 Nov 2026",
    daysAgo: 14,
    departure: "06:00",
    returnTime: "13:15",
    zone: "Zona D",
    region: "Laut Selatan",
    catch: "Tongkol",
    profit: 1170000,
    estimatedProfit: 1210000,
    grossRevenue: 1699900,
    distance: 35,
    duration: "7j 15m",
    fuel: 68,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 45,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: 10,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
  {
    id: "#JN-2026-035",
    status: "Terlambat",
    vessel: "KM Sinar Laut",
    captainName: "Pak Rahmat",
    date: "19 Nov 2026",
    daysAgo: 20,
    departure: "04:50",
    returnTime: "14:10",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri & Tongkol",
    profit: 1420000,
    estimatedProfit: 1280000,
    grossRevenue: 1984600,
    distance: 39,
    duration: "9j 20m",
    fuel: 72,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 50,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: 65,
    checkedInBy: "Petugas Dermaga (HITL)",
  },
  {
    id: "#JN-2026-034",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "17 Nov 2026",
    daysAgo: 22,
    departure: "05:15",
    returnTime: "11:50",
    zone: "Zona A",
    region: "Teluk Timur",
    catch: "Kembung",
    profit: 780000,
    estimatedProfit: 820000,
    grossRevenue: 1143900,
    distance: 24,
    duration: "6j 35m",
    fuel: 48,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 25,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -5,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
  {
    id: "#JN-2026-033",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "12 Nov 2026",
    daysAgo: 27,
    departure: "04:40",
    returnTime: "12:00",
    zone: "Zona B",
    region: "Teluk Timur",
    catch: "Tongkol & Cakalang",
    profit: 1320000,
    estimatedProfit: 1250000,
    grossRevenue: 1801600,
    distance: 33,
    duration: "7j 20m",
    fuel: 62,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 40,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -12,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
  {
    id: "#JN-2026-032",
    status: "Selesai",
    vessel: "KM Sinar Laut",
    captainName: "Pak Rahmat",
    date: "5 Nov 2026",
    daysAgo: 34,
    departure: "05:35",
    returnTime: "12:40",
    zone: "Zona D",
    region: "Laut Selatan",
    catch: "Cakalang",
    profit: 1040000,
    estimatedProfit: 990000,
    grossRevenue: 1507300,
    distance: 31,
    duration: "7j 05m",
    fuel: 61,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 35,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: 5,
    checkedInBy: "Pak Rahmat (Nakhoda)",
  },
  {
    id: "#JN-2026-031",
    status: "Selesai",
    vessel: "KM Bahari 02",
    captainName: "Pak Budi",
    date: "28 Okt 2026",
    daysAgo: 42,
    departure: "04:55",
    returnTime: "11:25",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri",
    profit: 920000,
    estimatedProfit: 950000,
    grossRevenue: 1332200,
    distance: 27,
    duration: "6j 30m",
    fuel: 54,
    fuelPricePerLiter: DEFAULT_FUEL_PRICE,
    iceKg: 30,
    icePricePerKg: DEFAULT_ICE_PRICE,
    returnDeviationMinutes: -8,
    checkedInBy: "Pak Budi (Nakhoda)",
  },
];

const PAGE_SIZE_OPTIONS = [5, 10];

function formatRupiah(value: number) {
  return `Rp${Math.round(value).toLocaleString("id-ID")}`;
}

function parseDurationHours(duration: string) {
  const hoursMatch = duration.match(/(\d+)\s*j/i);
  const minsMatch = duration.match(/(\d+)\s*m/i);
  const hours = hoursMatch ? Number(hoursMatch[1]) : 0;
  const mins = minsMatch ? Number(minsMatch[1]) : 0;
  const total = hours + mins / 60;
  return total > 0 ? total : 1;
}

function parseDepartureHour(time: string) {
  const match = time.match(/(\d{1,2})[:.]/);
  return match ? Number(match[1]) : 5;
}

function parseTimeToMinutes(time: string) {
  const match = time.match(/(\d{1,2})[:.](\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatMinutesToTime(totalMinutes: number) {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hours = String(Math.floor(normalized / 60)).padStart(2, "0");
  const mins = String(normalized % 60).padStart(2, "0");
  return `${hours}:${mins}`;
}

function getDepartureSlotKey(time: string): "dini_hari" | "pagi_awal" | "pagi" {
  const hour = parseDepartureHour(time);
  if (hour < 5) return "dini_hari";
  if (hour < 6) return "pagi_awal";
  return "pagi";
}

function getDurationBucketKey(duration: string): "pendek" | "sedang" | "panjang" {
  const hours = parseDurationHours(duration);
  if (hours < 7) return "pendek";
  if (hours <= 8) return "sedang";
  return "panjang";
}

function HoverMarqueeText({
  text,
  active,
}: {
  text: string;
  active: boolean;
}) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [overflowPx, setOverflowPx] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    const textEl = textRef.current;
    if (!container || !textEl) return;

    const measure = () => {
      const diff = textEl.scrollWidth - container.clientWidth;
      setOverflowPx(diff > 2 ? diff + 8 : 0);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [text]);

  const shouldScroll = active && overflowPx > 0;
  const durationSec = Math.max(2, overflowPx / 45);

  return (
    <span
      ref={containerRef}
      title={text}
      className="block min-w-0 flex-1 overflow-hidden whitespace-nowrap"
    >
      <span
        ref={textRef}
        className={`inline-block will-change-transform ${
          shouldScroll ? "" : "max-w-full truncate align-bottom"
        }`}
        style={{
          transform: shouldScroll
            ? `translateX(-${overflowPx}px)`
            : "translateX(0)",
          transitionProperty: "transform",
          transitionDuration: shouldScroll ? `${durationSec}s` : "0.35s",
          transitionTimingFunction: shouldScroll ? "linear" : "ease-out",
        }}
      >
        {text}
      </span>
    </span>
  );
}

function ZoneProfitRow({
  label,
  avg,
  count,
  barPct,
  isBest,
  isSelected,
}: {
  label: string;
  avg: number;
  count: number;
  barPct: number;
  isBest: boolean;
  isSelected: boolean;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className="space-y-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 font-bold text-ink">
          <HoverMarqueeText text={label} active={isHovered} />
          {isBest ? (
            <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
              Teratas
            </span>
          ) : null}
          {isSelected ? (
            <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-ocean-dark">
              Trip ini
            </span>
          ) : null}
        </span>
        <span className="shrink-0 font-extrabold text-safe-700 tabular-nums">
          {formatRupiah(avg)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all ${
              isSelected
                ? "bg-ocean"
                : isBest
                  ? "bg-emerald-500"
                  : "bg-slate-300"
            }`}
            style={{ width: `${barPct}%` }}
          />
        </div>
        <span className="w-11 shrink-0 text-right text-[10px] font-semibold text-muted tabular-nums">
          {count} trip
        </span>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: VoyageStatus }) {
  const isComplete = status === "Selesai";

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[10px] font-bold ${
        isComplete
          ? "bg-emerald-100 text-emerald-800"
          : "bg-rose-100 text-rose-700"
      }`}
    >
      {status}
    </span>
  );
}

function HistoryRow({
  voyage,
  selected,
  onSelect,
}: {
  voyage: Voyage;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        className={`grid w-full grid-cols-[60px_minmax(0,1fr)] items-center gap-x-3 gap-y-2 rounded-xl border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean sm:grid-cols-[76px_minmax(0,1fr)_auto] ${
          selected
            ? "border-ocean bg-blue-50/80 shadow-sm"
            : "border-transparent hover:border-blue-100 hover:bg-slate-50"
        }`}
      >
        <span className="relative h-18 overflow-hidden rounded-xl bg-navy-50">
          <BoatIllustration className="h-18 w-full" alt={`Ilustrasi ${voyage.vessel}`} />
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-extrabold text-ink">{voyage.id}</span>
            <StatusBadge status={voyage.status} />
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-muted">
            <CalendarDays size={13} className="shrink-0 text-ocean" />
            {voyage.date} · {voyage.departure} – {voyage.returnTime} WIB
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
            <MapPin size={13} className="shrink-0 text-ocean" />
            {voyage.zone} · {voyage.region}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Anchor size={13} className="shrink-0 text-ocean" />
            {voyage.catch}
          </span>
        </span>
        <span className="col-span-2 flex items-center justify-between gap-2 border-t border-slate-100 pt-2 sm:col-span-1 sm:justify-end sm:border-t-0 sm:pt-0">
          <span className="text-left sm:text-right">
            <span className="block text-sm font-extrabold text-safe-700 tabular-nums">
              {formatRupiah(voyage.profit)}
            </span>
            <span className="block text-[11px] font-medium text-muted">Untung Bersih</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-ocean-dark" />
        </span>
      </button>
    </li>
  );
}

export default function VoyageHistoryClient() {
  const { clockLabel, dateLabel } = useWorkspaceTime();
  const detailRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [activeTab, setActiveTab] = useState<"list" | "detail">("list");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [apiTrips, setApiTrips] = useState<TripListItem[] | null>(null);
  const [apiTotalItems, setApiTotalItems] = useState<number>(0);
  const [apiTotalPages, setApiTotalPages] = useState<number>(1);
  const [selectedDetail, setSelectedDetail] = useState<TripDetailData | null>(
    null,
  );
  const [insightData, setInsightData] = useState<TripInsightResponse | null>(
    null,
  );
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);
  const [insightRefreshNonce, setInsightRefreshNonce] = useState(0);
  const [scheduleModal, setScheduleModal] = useState<{
    title: string;
    subtitle: string;
    trips: Voyage[];
  } | null>(null);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  useEffect(() => {
    if (!scheduleModal) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setScheduleModal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [scheduleModal]);

  const mapApiItemToVoyage = (item: TripListItem): Voyage => {
    const dep = new Date(item.plannedDepartureAt);
    const estRet = new Date(item.estimatedReturnAt);
    const ret = new Date(item.actualReturnAt ?? item.estimatedReturnAt);
    const daysAgo = Math.max(
      0,
      Math.floor((Date.now() - dep.getTime()) / 86_400_000),
    );
    const deviationMinutes = Math.round(
      (ret.getTime() - estRet.getTime()) / 60_000,
    );
    const dateFormatter = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const timeFormatter = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    return {
      id: item.tripCode,
      status: item.status === "OVERDUE" || item.hasOverdueAlert ? "Terlambat" : "Selesai",
      vessel: item.vesselName,
      captainName: item.captainName,
      date: dateFormatter.format(dep),
      daysAgo,
      departure: timeFormatter.format(dep),
      returnTime: timeFormatter.format(ret),
      zone: item.targetZoneCode,
      region: item.targetZoneName,
      catch: item.targetFishes.length > 0 ? item.targetFishes.join(" & ") : "Campuran",
      profit: item.actualProfit ?? item.estimatedNetProfit,
      estimatedProfit: item.estimatedNetProfit,
      grossRevenue: item.estimatedGrossRevenue,
      distance: Math.round(item.distanceKm),
      duration: item.durationLabel,
      fuel: Math.round(item.fuelLiters),
      fuelPricePerLiter: DEFAULT_FUEL_PRICE,
      iceKg: Math.round(item.iceKg),
      icePricePerKg: DEFAULT_ICE_PRICE,
      returnDeviationMinutes: deviationMinutes,
      checkedInBy: `${item.captainName} (Nakhoda)`,
    };
  };

  useEffect(() => {
    let active = true;
    setIsLoadingHistory(true);

    fetchTripsList({
      range: "all",
      page,
      pageSize,
    })
      .then((res) => {
        if (!active) return;
        setApiTrips(res.items);
        setApiTotalItems(res.pagination.totalItems);
        setApiTotalPages(res.pagination.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setApiTrips(null);
      })
      .finally(() => {
        if (active) setIsLoadingHistory(false);
      });

    return () => {
      active = false;
    };
  }, [page, pageSize]);

  const useServerData = apiTrips !== null && apiTrips.length > 0;

  useEffect(() => {
    if (!useServerData || !apiTrips || !selectedId) {
      return;
    }
    const match = apiTrips.find((t) => t.tripCode === selectedId);
    if (!match) return;

    let active = true;
    fetchTripDetail(match.tripId)
      .then((detail) => {
        if (active) setSelectedDetail(detail);
      })
      .catch(() => {
        if (active) setSelectedDetail(null);
      });
    return () => {
      active = false;
    };
  }, [useServerData, apiTrips, selectedId]);

  const filteredVoyages = useMemo(() => {
    if (useServerData && apiTrips) {
      return apiTrips.map(mapApiItemToVoyage);
    }

    return voyages;
  }, [useServerData, apiTrips]);

  const pageCount = useServerData
    ? Math.max(1, apiTotalPages)
    : Math.max(1, Math.ceil(filteredVoyages.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageVoyages = useServerData
    ? filteredVoyages
    : filteredVoyages.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      );
  const selectedVoyage = selectedId
    ? (filteredVoyages.find((voyage) => voyage.id === selectedId) ?? null)
    : null;
  const displayTotalCount = useServerData ? apiTotalItems : filteredVoyages.length;

  const openListTab = () => {
    setActiveTab("list");
    setSelectedId(null);
    setSelectedDetail(null);
  };

  const clearSelectedFilter = () => {
    setSelectedId(null);
    setSelectedDetail(null);
  };

  const totalProfit = useMemo(
    () => filteredVoyages.reduce((sum, item) => sum + item.profit, 0),
    [filteredVoyages],
  );
  const avgProfit = useMemo(
    () =>
      filteredVoyages.length > 0
        ? Math.round(totalProfit / filteredVoyages.length)
        : 0,
    [filteredVoyages.length, totalProfit],
  );
  const avgDurationHours = useMemo(() => {
    if (filteredVoyages.length === 0) return 0;
    const sum = filteredVoyages.reduce(
      (acc, item) => acc + parseDurationHours(item.duration),
      0,
    );
    return sum / filteredVoyages.length;
  }, [filteredVoyages]);
  const avgProfitPerHour = useMemo(() => {
    if (filteredVoyages.length === 0) return 0;
    const totalHours = filteredVoyages.reduce(
      (acc, item) => acc + parseDurationHours(item.duration),
      0,
    );
    return totalHours > 0 ? Math.round(totalProfit / totalHours) : 0;
  }, [filteredVoyages, totalProfit]);
  const onTimeCount = useMemo(
    () => filteredVoyages.filter((item) => item.status === "Selesai").length,
    [filteredVoyages],
  );

  // Level 2: Insight Waktu Efektif Berlayar
  const departureSlots = useMemo(() => {
    const defs = [
      { key: "dini_hari" as const, label: "Dini Hari", range: "03:00–04:59" },
      { key: "pagi_awal" as const, label: "Pagi Awal", range: "05:00–05:59" },
      { key: "pagi" as const, label: "Pagi", range: "≥ 06:00" },
    ];
    const stats = defs.map((def) => {
      const items = filteredVoyages.filter(
        (v) => getDepartureSlotKey(v.departure) === def.key,
      );
      const count = items.length;
      const sumProfit = items.reduce((acc, v) => acc + v.profit, 0);
      const sumHours = items.reduce(
        (acc, v) => acc + parseDurationHours(v.duration),
        0,
      );
      const avgSlotProfit = count > 0 ? Math.round(sumProfit / count) : 0;
      const profitPerHour = sumHours > 0 ? Math.round(sumProfit / sumHours) : 0;
      return { ...def, count, avgProfit: avgSlotProfit, profitPerHour };
    });
    const maxPerHour = Math.max(1, ...stats.map((s) => s.profitPerHour));
    const bestKey = stats
      .filter((s) => s.count > 0)
      .sort((a, b) => b.profitPerHour - a.profitPerHour)[0]?.key;
    return stats.map((s) => ({
      ...s,
      barPct: s.count > 0 ? Math.max(12, Math.round((s.profitPerHour / maxPerHour) * 100)) : 0,
      isBest: s.key === bestKey && s.count > 0,
    }));
  }, [filteredVoyages]);

  const durationBuckets = useMemo(() => {
    const defs = [
      { key: "pendek" as const, label: "Pendek", range: "< 7 jam" },
      { key: "sedang" as const, label: "Sedang", range: "7–8 jam" },
      { key: "panjang" as const, label: "Panjang", range: "> 8 jam" },
    ];
    const stats = defs.map((def) => {
      const items = filteredVoyages.filter(
        (v) => getDurationBucketKey(v.duration) === def.key,
      );
      const count = items.length;
      const sumProfit = items.reduce((acc, v) => acc + v.profit, 0);
      const sumFuel = items.reduce((acc, v) => acc + v.fuel, 0);
      const avgBucketProfit = count > 0 ? Math.round(sumProfit / count) : 0;
      const profitPerLiter = sumFuel > 0 ? Math.round(sumProfit / sumFuel) : 0;
      return { ...def, count, avgProfit: avgBucketProfit, profitPerLiter };
    });
    const maxAvg = Math.max(1, ...stats.map((s) => s.avgProfit));
    const bestKey = stats
      .filter((s) => s.count > 0)
      .sort((a, b) => b.avgProfit - a.avgProfit)[0]?.key;
    return stats.map((s) => ({
      ...s,
      barPct: s.count > 0 ? Math.max(12, Math.round((s.avgProfit / maxAvg) * 100)) : 0,
      isBest: s.key === bestKey && s.count > 0,
    }));
  }, [filteredVoyages]);

  // Level 3: Performa Zona & Komoditas
  const zoneBreakdown = useMemo(() => {
    const map = new Map<string, { zone: string; label: string; total: number; count: number }>();
    for (const v of filteredVoyages) {
      const existing = map.get(v.zone);
      if (existing) {
        existing.total += v.profit;
        existing.count += 1;
      } else {
        map.set(v.zone, {
          zone: v.zone,
          label: `${v.zone} · ${v.region}`,
          total: v.profit,
          count: 1,
        });
      }
    }
    const list = Array.from(map.values())
      .map((entry) => ({
        ...entry,
        avg: Math.round(entry.total / entry.count),
      }))
      .sort((a, b) => b.avg - a.avg);
    const maxAvg = Math.max(1, ...list.map((z) => z.avg));
    return list.map((z, idx) => ({
      ...z,
      barPct: Math.max(14, Math.round((z.avg / maxAvg) * 100)),
      isBest: idx === 0,
    }));
  }, [filteredVoyages]);

  const fishInsight = useMemo(() => {
    const map = new Map<string, { name: string; total: number; count: number }>();
    for (const v of filteredVoyages) {
      const names = v.catch.split(/\s*&\s*/).map((s) => s.trim()).filter(Boolean);
      for (const name of names) {
        const existing = map.get(name);
        if (existing) {
          existing.total += v.profit;
          existing.count += 1;
        } else {
          map.set(name, { name, total: v.profit, count: 1 });
        }
      }
    }
    let best: { name: string; avg: number; count: number } | null = null;
    for (const entry of map.values()) {
      const avg = Math.round(entry.total / entry.count);
      if (!best || avg > best.avg) {
        best = { name: entry.name, avg, count: entry.count };
      }
    }
    return best;
  }, [filteredVoyages]);

  const trendVoyages = useMemo(() => {
    const list = filteredVoyages.slice(0, 6).reverse();
    const maxProfit = Math.max(1, ...list.map((v) => v.profit));
    return list.map((v) => ({
      id: v.id,
      shortId: v.id.split("-").pop() ?? v.id,
      profit: v.profit,
      heightPct: Math.max(16, Math.round((v.profit / maxProfit) * 100)),
      status: v.status,
    }));
  }, [filteredVoyages]);

  // Level 4: Metrik detail untuk perjalanan terpilih
  const detailMatch =
    useServerData && selectedDetail && selectedDetail.tripCode === selectedVoyage?.id
      ? selectedDetail
      : null;

  const selectedMetrics = useMemo(() => {
    if (!selectedVoyage) return null;
    const fuelLiters = detailMatch?.fuelLiters ?? selectedVoyage.fuel;
    const fuelPrice =
      detailMatch?.fuelPricePerLiter ?? selectedVoyage.fuelPricePerLiter;
    const iceKg = detailMatch?.iceKg ?? selectedVoyage.iceKg;
    const icePrice = detailMatch?.icePricePerKg ?? selectedVoyage.icePricePerKg;
    const fuelCost = Math.round(fuelLiters * fuelPrice);
    const iceCost = Math.round(iceKg * icePrice);
    const totalCost = fuelCost + iceCost;

    const actualProfit =
      detailMatch?.actualProfit ?? selectedVoyage.profit;
    const grossRevenue =
      detailMatch?.estimatedGrossRevenue ?? selectedVoyage.grossRevenue;
    const costRatioPct =
      grossRevenue > 0 ? Math.round((totalCost / grossRevenue) * 100) : 0;
    const roiPct =
      totalCost > 0 ? Math.round((actualProfit / totalCost) * 100) : 0;
    const durationHours = parseDurationHours(selectedVoyage.duration);
    const profitPerHour = Math.round(actualProfit / durationHours);
    const profitVsAvgPct =
      avgProfit > 0 ? Math.round(((actualProfit - avgProfit) / avgProfit) * 100) : 0;
    const durationVsAvgPct =
      avgDurationHours > 0
        ? Math.round(((durationHours - avgDurationHours) / avgDurationHours) * 100)
        : 0;
    const profitPerLiter =
      fuelLiters > 0 ? Math.round(actualProfit / fuelLiters) : 0;
    const distanceKm = detailMatch?.distanceKm ?? selectedVoyage.distance;
    const profitPerKm =
      distanceKm > 0 ? Math.round(actualProfit / distanceKm) : 0;

    const departureSlotKey = getDepartureSlotKey(selectedVoyage.departure);
    const durationBucketKey = getDurationBucketKey(selectedVoyage.duration);

    const overdueTolerance = detailMatch?.overdueToleranceMinutes ?? 90;
    const deviationMinutes = selectedVoyage.returnDeviationMinutes;
    const checkedInBy =
      detailMatch?.checkedInByName
        ? detailMatch.checkedInByName
        : selectedVoyage.checkedInBy;
    const latestAlert =
      detailMatch && detailMatch.overdueAlerts.length > 0
        ? detailMatch.overdueAlerts[0]
        : null;

    return {
      fuelLiters,
      fuelPrice,
      iceKg,
      icePrice,
      fuelCost,
      iceCost,
      totalCost,
      costRatioPct,
      actualProfit,
      grossRevenue,
      roiPct,
      durationHours,
      profitPerHour,
      profitVsAvgPct,
      durationVsAvgPct,
      profitPerLiter,
      distanceKm,
      profitPerKm,
      departureSlotKey,
      durationBucketKey,
      overdueTolerance,
      deviationMinutes,
      checkedInBy,
      latestAlert,
    };
  }, [avgDurationHours, avgProfit, detailMatch, selectedVoyage]);

  const aggregateMetrics = useMemo(() => {
    const count = filteredVoyages.length;
    const fuelLiters = filteredVoyages.reduce((sum, v) => sum + v.fuel, 0);
    const iceKg = filteredVoyages.reduce((sum, v) => sum + v.iceKg, 0);
    const fuelCost = filteredVoyages.reduce(
      (sum, v) => sum + Math.round(v.fuel * v.fuelPricePerLiter),
      0,
    );
    const iceCost = filteredVoyages.reduce(
      (sum, v) => sum + Math.round(v.iceKg * v.icePricePerKg),
      0,
    );
    const totalCost = fuelCost + iceCost;
    const grossRevenue = filteredVoyages.reduce((sum, v) => sum + v.grossRevenue, 0);
    const totalDistance = filteredVoyages.reduce((sum, v) => sum + v.distance, 0);
    const costRatioPct =
      grossRevenue > 0 ? Math.round((totalCost / grossRevenue) * 100) : 0;
    const roiPct = totalCost > 0 ? Math.round((totalProfit / totalCost) * 100) : 0;
    const profitPerLiter = fuelLiters > 0 ? Math.round(totalProfit / fuelLiters) : 0;
    const profitPerKm = totalDistance > 0 ? Math.round(totalProfit / totalDistance) : 0;
    const vesselCount = new Set(filteredVoyages.map((v) => v.vessel)).size;
    const lateCount = count - onTimeCount;
    const avgDeviationMinutes =
      count > 0
        ? Math.round(
            filteredVoyages.reduce((sum, v) => sum + v.returnDeviationMinutes, 0) /
              count,
          )
        : 0;
    const officerVerifiedCount = filteredVoyages.filter((v) =>
      v.checkedInBy.toLowerCase().includes("petugas"),
    ).length;

    const avgFuelLiters = count > 0 ? Math.round(fuelLiters / count) : 0;
    const avgDistanceKm = count > 0 ? Math.round(totalDistance / count) : 0;
    const avgIceKg = count > 0 ? Math.round(iceKg / count) : 0;

    const departureMinutes = filteredVoyages
      .map((v) => parseTimeToMinutes(v.departure))
      .filter((m): m is number => m !== null);
    const earliestDeparture =
      departureMinutes.length > 0
        ? formatMinutesToTime(Math.min(...departureMinutes))
        : "-";
    const latestDeparture =
      departureMinutes.length > 0
        ? formatMinutesToTime(Math.max(...departureMinutes))
        : "-";

    const returnMinutes = filteredVoyages
      .map((v) => parseTimeToMinutes(v.returnTime))
      .filter((m): m is number => m !== null);
    const avgReturnTime =
      returnMinutes.length > 0
        ? formatMinutesToTime(
            returnMinutes.reduce((sum, m) => sum + m, 0) / returnMinutes.length,
          )
        : "-";

    return {
      count,
      fuelLiters,
      iceKg,
      fuelCost,
      iceCost,
      totalCost,
      grossRevenue,
      totalDistance,
      avgFuelLiters,
      avgDistanceKm,
      avgIceKg,
      earliestDeparture,
      latestDeparture,
      avgReturnTime,
      costRatioPct,
      roiPct,
      profitPerLiter,
      profitPerKm,
      vesselCount,
      lateCount,
      avgDeviationMinutes,
      officerVerifiedCount,
    };
  }, [filteredVoyages, onTimeCount, totalProfit]);

  const selectedApiTrip =
    useServerData && apiTrips && selectedId
      ? (apiTrips.find((t) => t.tripCode === selectedId) ?? null)
      : null;

  useEffect(() => {
    if (!useServerData || activeTab !== "detail") {
      return;
    }

    let active = true;
    const isManualRefresh = insightRefreshNonce > 0;
    const targetTripId = selectedApiTrip?.tripId;

    setIsLoadingInsights(true);
    fetchTripInsights({
      tripId: targetTripId,
      refresh: isManualRefresh,
    })
      .then((res) => {
        if (active) setInsightData(res);
      })
      .catch(() => {
        if (active) setInsightData(null);
      })
      .finally(() => {
        if (active) setIsLoadingInsights(false);
      });

    return () => {
      active = false;
    };
  }, [useServerData, activeTab, selectedApiTrip?.tripId, insightRefreshNonce]);

  const fallbackInsightItems = useMemo<TripInsightItem[]>(() => {
    const bestSlot = departureSlots.find((s) => s.isBest) ?? null;
    const bestZone = zoneBreakdown[0] ?? null;
    const weakestZone =
      zoneBreakdown.length > 1 ? zoneBreakdown[zoneBreakdown.length - 1] : null;

    if (selectedVoyage && selectedMetrics) {
      const otherTrips = filteredVoyages.filter((v) => v.id !== selectedVoyage.id);
      const compareAvgProfit =
        otherTrips.length > 0
          ? Math.round(
              otherTrips.reduce((s, v) => s + v.profit, 0) / otherTrips.length,
            )
          : avgProfit;
      const diffPct =
        compareAvgProfit > 0
          ? Math.round(
              ((selectedMetrics.actualProfit - compareAvgProfit) /
                compareAvgProfit) *
                100,
            )
          : 0;
      const otherFuelSum = otherTrips.reduce((s, v) => s + v.fuel, 0);
      const otherProfitSum = otherTrips.reduce((s, v) => s + v.profit, 0);
      const comparePerLiter =
        otherFuelSum > 0
          ? Math.round(otherProfitSum / otherFuelSum)
          : aggregateMetrics.profitPerLiter;
      const fuelDiff = selectedMetrics.profitPerLiter - comparePerLiter;

      return [
        {
          severity:
            diffPct >= 5 ? "positive" : diffPct <= -5 ? "negative" : "warning",
          headline:
            diffPct >= 0
              ? `Untung bersih naik ${diffPct}% dibanding riwayat lainnya.`
              : `Untung bersih turun ${Math.abs(diffPct)}% dibanding riwayat lainnya.`,
          detail: `${selectedVoyage.id}: ${formatRupiah(selectedMetrics.actualProfit)} vs rata-rata ${formatRupiah(compareAvgProfit)}.`,
        },
        {
          severity: fuelDiff >= 0 ? "positive" : "warning",
          headline:
            fuelDiff >= 0
              ? `Efisiensi solar lebih hemat di ${selectedVoyage.zone}.`
              : `Efisiensi solar di ${selectedVoyage.zone} masih bisa ditekan.`,
          detail: `${formatRupiah(selectedMetrics.profitPerLiter)}/L vs rata-rata sebelumnya ${formatRupiah(comparePerLiter)}/L.`,
        },
        {
          severity: "positive",
          headline: bestSlot
            ? `Waktu berangkat paling efektif ada di ${bestSlot.label}.`
            : `Jam berangkat ${selectedVoyage.departure} WIB tercatat stabil.`,
          detail: bestSlot
            ? `Rata-rata ${formatRupiah(bestSlot.profitPerHour)}/jam dibanding perjalanan ini ${formatRupiah(selectedMetrics.profitPerHour)}/jam.`
            : `Durasi melaut ${selectedVoyage.duration} dengan ${Math.round(selectedMetrics.iceKg)} kg es batu.`,
        },
      ];
    }

    const latestTrip = filteredVoyages[0] ?? null;
    const pastTrips = filteredVoyages.slice(1);
    const pastAvgProfit =
      pastTrips.length > 0
        ? Math.round(
            pastTrips.reduce((s, v) => s + v.profit, 0) / pastTrips.length,
          )
        : avgProfit;
    const latestDiffPct =
      latestTrip && pastAvgProfit > 0
        ? Math.round(((latestTrip.profit - pastAvgProfit) / pastAvgProfit) * 100)
        : 0;

    return [
      {
        severity:
          latestDiffPct >= 5
            ? "positive"
            : latestDiffPct <= -5
              ? "negative"
              : "warning",
        headline:
          latestTrip && pastTrips.length > 0
            ? `Tren untung ${latestDiffPct >= 0 ? "naik" : "turun"} ${Math.abs(latestDiffPct)}% dibanding sebelumnya.`
            : `Rata-rata untung bersih di ${formatRupiah(avgProfit)}/perjalanan.`,
        detail:
          latestTrip && pastTrips.length > 0
            ? `Perjalanan ${latestTrip.id} ${formatRupiah(latestTrip.profit)} dibanding rata-rata sebelumnya ${formatRupiah(pastAvgProfit)}.`
            : `Total ${filteredVoyages.length} perjalanan dengan rata-rata ${aggregateMetrics.avgFuelLiters} L solar.`,
      },
      {
        severity: weakestZone ? "warning" : "positive",
        headline: weakestZone
          ? `Performa ${weakestZone.zone} tertinggal dari zona terbaik.`
          : `Efisiensi solar rata-rata ${formatRupiah(aggregateMetrics.profitPerLiter)}/L.`,
        detail:
          weakestZone && bestZone
            ? `${weakestZone.zone} ${formatRupiah(weakestZone.avg)}/trip vs ${bestZone.zone} ${formatRupiah(bestZone.avg)}/trip.`
            : `Acuan rata-rata bekal: ${aggregateMetrics.avgFuelLiters} L solar & ${aggregateMetrics.avgIceKg} kg es.`,
      },
      {
        severity: "positive",
        headline: bestZone
          ? `${bestZone.zone}${fishInsight ? ` & ${fishInsight.name}` : ""} paling konsisten cuan.`
          : `Pola jam berangkat efektif sudah terpetakan.`,
        detail: bestSlot
          ? `Berangkat ${bestSlot.label} (${bestSlot.range}) rata-rata ${formatRupiah(bestSlot.profitPerHour)}/jam.`
          : `Rata-rata kembali ke dermaga sekitar ${aggregateMetrics.avgReturnTime} WIB.`,
      },
    ];
  }, [
    aggregateMetrics,
    avgProfit,
    departureSlots,
    filteredVoyages,
    fishInsight,
    selectedMetrics,
    selectedVoyage,
    zoneBreakdown,
  ]);

  const activeInsightMatchesMode =
    insightData !== null &&
    (selectedVoyage
      ? insightData.mode === "SINGLE_TRIP" &&
        insightData.tripCode === selectedVoyage.id
      : insightData.mode === "OVERALL");

  const displayedInsightItems = activeInsightMatchesMode
    ? insightData.items
    : fallbackInsightItems;

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<History size={26} strokeWidth={2} />}
          title="Riwayat Pelayaran"
          subtitle="Lihat riwayat perjalanan kapal dan hasilnya."
        />
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <div className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-navy-950/55 px-3 backdrop-blur-xs">
            <Clock3 size={13} className="shrink-0 text-sky-200" />
            <span className="text-xs font-bold leading-none">{clockLabel}</span>
            <span className="text-white/35" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] font-medium leading-none text-sky-100/85">
              {dateLabel}
            </span>
          </div>
        </div>
      </Header>
      <main className="mx-auto w-full max-w-360 space-y-4 p-4 sm:p-6">
        {/* Ringkasan Cepat */}
        <section
          aria-label="Ringkasan riwayat"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-sm shadow-slate-900/5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
              <Ship size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Total Perjalanan</p>
              <p className="text-lg font-extrabold text-ink tabular-nums">
                {displayTotalCount} kali
              </p>
              <p className="text-[11px] font-medium text-muted">
                {onTimeCount} dari {filteredVoyages.length} tepat waktu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200/80 bg-safe-50/70 px-4 py-3.5 shadow-sm shadow-slate-900/5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-safe-700">
              <TrendingUp size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-800">Total Untung Bersih</p>
              <p className="truncate text-lg font-extrabold text-safe-700 tabular-nums">
                {formatRupiah(totalProfit)}
              </p>
              <p className="text-[11px] font-medium text-emerald-700/80">
                Semua riwayat perjalanan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-sm shadow-slate-900/5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <Coins size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Rata-rata Profit / Trip</p>
              <p className="truncate text-lg font-extrabold text-ink tabular-nums">
                {formatRupiah(avgProfit)}
              </p>
              <p className="text-[11px] font-medium text-muted">
                Per sekali melaut
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/60 px-4 py-3.5 shadow-sm shadow-slate-900/5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-ocean-dark">
              <Timer size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-sky-900">Untung / Jam Melaut</p>
              <p className="truncate text-lg font-extrabold text-ocean-dark tabular-nums">
                {formatRupiah(avgProfitPerHour)}
              </p>
              <p className="text-[11px] font-medium text-sky-800/80">
                Rata-rata durasi {avgDurationHours.toFixed(1)} jam
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-4">
          <div
            role="tablist"
            aria-label="Tampilan riwayat pelayaran"
            className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-full border border-slate-200/90 bg-white p-1.5 shadow-sm shadow-slate-900/5 sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              id="tab-daftar-riwayat"
              aria-selected={activeTab === "list"}
              aria-controls="panel-daftar-riwayat"
              onClick={openListTab}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean sm:flex-none ${
                activeTab === "list"
                  ? "bg-ocean text-white shadow-sm"
                  : "text-muted hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <ClipboardList size={15} aria-hidden="true" />
              <span>Daftar Riwayat</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                  activeTab === "list"
                    ? "bg-white/20 text-white"
                    : "bg-slate-100 text-muted"
                }`}
              >
                {displayTotalCount}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              id="tab-rincian-evaluasi"
              aria-selected={activeTab === "detail"}
              aria-controls="panel-rincian-evaluasi"
              onClick={() => setActiveTab("detail")}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean sm:flex-none ${
                activeTab === "detail"
                  ? "bg-ocean text-white shadow-sm"
                  : "text-muted hover:bg-slate-100 hover:text-ink"
              }`}
            >
              <BarChart3 size={15} aria-hidden="true" />
              <span>Rincian &amp; Evaluasi</span>
            </button>
          </div>

          {activeTab === "list" ? (
            <div
              id="panel-daftar-riwayat"
              role="tabpanel"
              aria-labelledby="tab-daftar-riwayat"
              className="min-w-0"
            >
              <Card className="flex min-h-0 min-w-0 flex-col p-4 sm:p-5">
                <CardTitle
                  icon={<ClipboardList size={21} />}
                  aside={
                    <span className="text-xs font-semibold text-muted">
                      {isLoadingHistory ? "Memuat..." : `${displayTotalCount} perjalanan`}
                    </span>
                  }
                >
                  Daftar Riwayat
                </CardTitle>

                <div className="min-h-0 flex-1 overflow-y-auto">
                  {pageVoyages.length > 0 ? (
                    <ul className="space-y-1.5">
                      {pageVoyages.map((voyage) => (
                        <HistoryRow
                          key={voyage.id}
                          voyage={voyage}
                          selected={selectedVoyage?.id === voyage.id}
                          onSelect={() => {
                            setSelectedId(voyage.id);
                            setActiveTab("detail");
                            detailRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                          }}
                        />
                      ))}
                    </ul>
                  ) : (
                <div className="grid min-h-64 place-items-center px-6 text-center">
                  <div>
                    <Search size={28} className="mx-auto text-slate-300" />
                    <p className="mt-3 text-sm font-bold text-ink">
                      Riwayat tidak ditemukan
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      Coba ubah kata pencarian atau filter yang dipilih.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Halaman sebelumnya"
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-blue-100 text-ocean-dark transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-current={currentPage === pageNumber ? "page" : undefined}
                      onClick={() => setPage(pageNumber)}
                      className={`grid h-8 min-w-8 place-items-center rounded-lg px-2 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
                        currentPage === pageNumber
                          ? "bg-ocean text-white"
                          : "border border-blue-100 text-ocean-dark hover:bg-blue-50"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  aria-label="Halaman berikutnya"
                  disabled={currentPage === pageCount}
                  onClick={() =>
                    setPage((value) => Math.min(pageCount, value + 1))
                  }
                  className="grid h-8 w-8 place-items-center rounded-lg border border-blue-100 text-ocean-dark transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronRight size={17} />
                </button>
              </div>

              <label className="flex items-center gap-2 text-[11px] text-muted">
                Tampilkan:
                <select
                  aria-label="Jumlah perjalanan per halaman"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setPage(1);
                  }}
                  className="rounded-lg border border-blue-100 bg-white px-2 py-1.5 font-semibold text-ink"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </Card>
            </div>
          ) : (
            <div
              ref={detailRef}
              id="panel-rincian-evaluasi"
              role="tabpanel"
              aria-labelledby="tab-rincian-evaluasi"
              className="flex min-w-0 scroll-mt-4 flex-col gap-4"
            >
              {/* Filter pill ketika user memilih salah satu riwayat */}
              {selectedVoyage ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-ocean/30 bg-blue-50 py-1.5 pr-1.5 pl-3.5 text-xs font-bold text-ocean-dark shadow-xs">
                    <span>
                      Riwayat: {selectedVoyage.id} · {selectedVoyage.vessel}
                    </span>
                    <button
                      type="button"
                      onClick={clearSelectedFilter}
                      aria-label={`Hapus filter riwayat ${selectedVoyage.id}`}
                      className="grid size-5 place-items-center rounded-full bg-ocean/15 text-ocean-dark transition hover:bg-ocean hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                    >
                      <X size={12} strokeWidth={2.5} aria-hidden="true" />
                    </button>
                  </span>
                  <span className="text-[11px] font-medium text-muted">
                    Klik × untuk melihat keseluruhan riwayat
                  </span>
                </div>
              ) : null}

              {filteredVoyages.length > 0 ? (
                <>
                  {/* LEVEL 1 — GAMBARAN UMUM OPERASIONAL & JAM MELAUT */}
                  <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-line pb-2.5">
                      <CheckCircle2
                        size={22}
                        className="shrink-0 text-emerald-600"
                      />
                      <h2 className="min-w-0 flex-1 text-base font-extrabold text-ink">
                        {selectedVoyage
                          ? `Rincian Perjalanan ${selectedVoyage.id}`
                          : "Ringkasan Keseluruhan Riwayat"}
                      </h2>
                      {selectedVoyage ? (
                        <StatusBadge status={selectedVoyage.status} />
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-ocean-dark">
                          {aggregateMetrics.count} perjalanan
                        </span>
                      )}
                    </div>

                    {selectedVoyage && selectedMetrics ? (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100/80 text-amber-700">
                            <Fuel size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Solar Dipakai
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {Math.round(selectedMetrics.fuelLiters)} Liter
                            </p>
                            <p className="text-[11px] font-medium text-muted tabular-nums">
                              Rata-rata semua trip: {aggregateMetrics.avgFuelLiters} L
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100/80 text-ocean-dark">
                            <Waves size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Jarak Tempuh
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              ± {Math.round(selectedMetrics.distanceKm)} km
                            </p>
                            <p className="text-[11px] font-medium text-muted tabular-nums">
                              Rata-rata semua trip: {aggregateMetrics.avgDistanceKm} km
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-100/80 text-cyan-800">
                            <Snowflake size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Es Batu Dibawa
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {Math.round(selectedMetrics.iceKg)} kg
                            </p>
                            <p className="text-[11px] font-medium text-muted tabular-nums">
                              Rata-rata semua trip: {aggregateMetrics.avgIceKg} kg
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-safe-50/60 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-safe-700">
                            <Sunrise size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-800">
                              Jam Berangkat
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {selectedVoyage.departure} WIB
                            </p>
                            <p className="text-[11px] font-medium text-emerald-800/80 tabular-nums">
                              Paling pagi: {aggregateMetrics.earliestDeparture} WIB
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
                            <Moon size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-indigo-900">
                              Berangkat Paling Malam
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {aggregateMetrics.latestDeparture} WIB
                            </p>
                            <p className="text-[11px] font-medium text-indigo-800/80">
                              Dari keseluruhan riwayat
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-sky-50/60 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-ocean-dark">
                            <Clock3 size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-sky-900">
                              Jam Balik
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {selectedVoyage.returnTime} WIB
                            </p>
                            <p className="text-[11px] font-medium text-sky-800/80 tabular-nums">
                              Rata-rata balik: {aggregateMetrics.avgReturnTime} WIB
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100/80 text-amber-700">
                            <Fuel size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Rata-rata Solar Dipakai
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              ± {aggregateMetrics.avgFuelLiters} Liter
                            </p>
                            <p className="text-[11px] font-medium text-muted">
                              Per sekali berlayar
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100/80 text-ocean-dark">
                            <Waves size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Rata-rata Jarak Tempuh
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              ± {aggregateMetrics.avgDistanceKm} km
                            </p>
                            <p className="text-[11px] font-medium text-muted">
                              Per sekali berlayar
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/75 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-100/80 text-cyan-800">
                            <Snowflake size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-muted">
                              Rata-rata Es Dibawa
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              ± {aggregateMetrics.avgIceKg} kg
                            </p>
                            <p className="text-[11px] font-medium text-muted">
                              Per sekali berlayar
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/70 bg-safe-50/60 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-safe-700">
                            <Sunrise size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-emerald-800">
                              Berangkat Paling Pagi
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {aggregateMetrics.earliestDeparture} WIB
                            </p>
                            <p className="text-[11px] font-medium text-emerald-800/80">
                              Jam keberangkatan terawal
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-indigo-200/70 bg-indigo-50/50 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700">
                            <Moon size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-indigo-900">
                              Berangkat Paling Malam
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {aggregateMetrics.latestDeparture} WIB
                            </p>
                            <p className="text-[11px] font-medium text-indigo-800/80">
                              Jam keberangkatan terakhir
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-sky-200/70 bg-sky-50/60 p-3.5">
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-100 text-ocean-dark">
                            <Clock3 size={18} aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-sky-900">
                              Rata-rata Jam Balik
                            </p>
                            <p className="mt-0.5 text-lg font-extrabold text-ink tabular-nums">
                              {aggregateMetrics.avgReturnTime} WIB
                            </p>
                            <p className="text-[11px] font-medium text-sky-800/80">
                              Jam kembali ke dermaga
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>

                {/* LEVEL 2 — INSIGHT WAKTU EFEKTIF BERLAYAR */}
                <div className="grid min-w-0 gap-4 md:grid-cols-2">
                  <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                        <Sunrise size={16} className="shrink-0 text-amber-500" />
                        Jendela Jam Berangkat Efektif
                      </h3>
                      <span className="text-[11px] font-semibold text-muted">
                        Basis untung / jam
                      </span>
                    </div>
                    <div className="space-y-3">
                      {departureSlots.map((slot) => {
                        const isSelectedSlot =
                          selectedMetrics?.departureSlotKey === slot.key;
                        const matchingTrips = filteredVoyages.filter(
                          (v) => getDepartureSlotKey(v.departure) === slot.key,
                        );
                        return (
                          <button
                            key={slot.key}
                            type="button"
                            onClick={() =>
                              setScheduleModal({
                                title: `Jam Berangkat ${slot.label}`,
                                subtitle: `Rentang ${slot.range} · ${matchingTrips.length} perjalanan`,
                                trips: matchingTrips,
                              })
                            }
                            className={`block w-full rounded-xl border p-2.5 text-left transition hover:border-ocean/60 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
                              isSelectedSlot
                                ? "border-ocean/50 bg-blue-50/60"
                                : "border-slate-100 bg-slate-50/50"
                            }`}
                          >
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-xs">
                              <span className="flex items-center gap-1.5 font-bold text-ink">
                                {slot.label}
                                <span className="font-medium text-muted">
                                  ({slot.range})
                                </span>
                                {slot.isBest ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                    Paling Efektif
                                  </span>
                                ) : null}
                              </span>
                              <span className="font-extrabold text-safe-700 tabular-nums">
                                {slot.count > 0 ? `${formatRupiah(slot.profitPerHour)}/jam` : "Belum ada data"}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  slot.isBest ? "bg-emerald-500" : "bg-sky-400"
                                }`}
                                style={{ width: `${slot.barPct}%` }}
                              />
                            </div>
                            <p className="mt-1 flex items-center justify-between gap-2 text-[10.5px] font-medium text-muted tabular-nums">
                              <span>
                                {slot.count} trip · Rata-rata untung{" "}
                                {slot.count > 0 ? formatRupiah(slot.avgProfit) : "-"}
                                {isSelectedSlot ? " · Trip ini di slot ini" : ""}
                              </span>
                              <ChevronRight size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </Card>

                  <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                        <Timer size={16} className="shrink-0 text-ocean" />
                        Durasi Melaut Optimal
                      </h3>
                      <span className="text-[11px] font-semibold text-muted">
                        Basis rata-rata untung
                      </span>
                    </div>
                    <div className="space-y-3">
                      {durationBuckets.map((bucket) => {
                        const isSelectedBucket =
                          selectedMetrics?.durationBucketKey === bucket.key;
                        const matchingTrips = filteredVoyages.filter(
                          (v) => getDurationBucketKey(v.duration) === bucket.key,
                        );
                        return (
                          <button
                            key={bucket.key}
                            type="button"
                            onClick={() =>
                              setScheduleModal({
                                title: `Durasi ${bucket.label}`,
                                subtitle: `Rentang ${bucket.range} · ${matchingTrips.length} perjalanan`,
                                trips: matchingTrips,
                              })
                            }
                            className={`block w-full rounded-xl border p-2.5 text-left transition hover:border-ocean/60 hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
                              isSelectedBucket
                                ? "border-ocean/50 bg-blue-50/60"
                                : "border-slate-100 bg-slate-50/50"
                            }`}
                          >
                            <div className="mb-1 flex flex-wrap items-center justify-between gap-1.5 text-xs">
                              <span className="flex items-center gap-1.5 font-bold text-ink">
                                {bucket.label}
                                <span className="font-medium text-muted">
                                  ({bucket.range})
                                </span>
                                {bucket.isBest ? (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                    Paling Optimal
                                  </span>
                                ) : null}
                              </span>
                              <span className="font-extrabold text-ink tabular-nums">
                                {bucket.count > 0 ? formatRupiah(bucket.avgProfit) : "Belum ada data"}
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  bucket.isBest ? "bg-emerald-500" : "bg-amber-400"
                                }`}
                                style={{ width: `${bucket.barPct}%` }}
                              />
                            </div>
                            <p className="mt-1 flex items-center justify-between gap-2 text-[10.5px] font-medium text-muted tabular-nums">
                              <span>
                                {bucket.count} trip · Efisiensi{" "}
                                {bucket.count > 0 ? `${formatRupiah(bucket.profitPerLiter)}/L solar` : "-"}
                                {isSelectedBucket ? " · Trip ini di kategori ini" : ""}
                              </span>
                              <ChevronRight size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </Card>
                </div>

                {/* LEVEL 3 — PERFORMA ZONA, KOMODITAS & AI INSIGHT */}
                <div className="grid min-w-0 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                        <MapPin size={16} className="shrink-0 text-ocean" />
                        Perbandingan Profit per Zona
                      </h3>
                      <span className="text-[11px] font-semibold text-muted">
                        Rata-rata / trip
                      </span>
                    </div>
                    <div className="space-y-2.5">
                      {zoneBreakdown.map((item) => (
                        <ZoneProfitRow
                          key={item.zone}
                          label={item.label}
                          avg={item.avg}
                          count={item.count}
                          barPct={item.barPct}
                          isBest={item.isBest}
                          isSelected={
                            selectedVoyage
                              ? item.zone === selectedVoyage.zone
                              : false
                          }
                        />
                      ))}
                    </div>
                  </Card>

                  <Card className="flex min-w-0 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink">
                          <BarChart3 size={16} className="shrink-0 text-ocean" />
                          Ikan Teratas &amp; Tren Profit
                        </h3>
                        <span className="text-[11px] font-semibold text-muted">
                          {filteredVoyages.length} trip
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/70 bg-safe-50/70 px-3.5 py-2.5">
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-semibold text-emerald-800">
                            Komoditas Rata-rata Tertinggi
                          </p>
                          <p className="truncate text-sm font-extrabold text-ink">
                            {fishInsight?.name ?? "-"}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-extrabold text-safe-700 tabular-nums">
                            {fishInsight ? formatRupiah(fishInsight.avg) : "-"}
                          </p>
                          <p className="text-[10px] font-medium text-emerald-800/80">
                            {fishInsight ? `${fishInsight.count} trip` : ""}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <p className="mb-1.5 text-[10px] font-semibold text-muted">
                        Tren Untung Bersih ({trendVoyages.length} perjalanan terakhir)
                      </p>
                      <div className="flex h-20 items-end gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3 pt-3 pb-2">
                        {trendVoyages.map((bar) => (
                          <div
                            key={bar.id}
                            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                            title={`${bar.id}: ${formatRupiah(bar.profit)}`}
                          >
                            <div
                              className={`w-full max-w-8 rounded-t-md transition-all ${
                                selectedVoyage && bar.id === selectedVoyage.id
                                  ? "bg-ocean"
                                  : bar.status === "Terlambat"
                                    ? "bg-amber-400/85"
                                    : "bg-emerald-400/85"
                              }`}
                              style={{ height: `${bar.heightPct}%` }}
                            />
                            <span className="text-[9px] font-semibold leading-none text-muted tabular-nums">
                              #{bar.shortId}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Card>

                  {/* Kartu AI Insight (gaya ringkas ala Insight & Alert) */}
                  <Card className="flex min-w-0 flex-col p-4 sm:p-5 md:col-span-2 lg:col-span-1">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-ocean px-3 py-1.5 text-xs font-extrabold text-white shadow-xs">
                        <Lightbulb size={14} aria-hidden="true" />
                        <span>AI Insight</span>
                      </span>

                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold tracking-wide text-muted uppercase">
                          {selectedVoyage ? "PERJALANAN" : "OTOMATIS"}
                        </span>
                        {useServerData ? (
                          <button
                            type="button"
                            onClick={() => setInsightRefreshNonce((n) => n + 1)}
                            disabled={isLoadingInsights}
                            aria-label="Perbarui AI Insight"
                            title="Perbarui insight dari AI"
                            className="grid size-7 place-items-center rounded-lg border border-slate-200 text-muted transition hover:bg-slate-50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <RefreshCw
                              size={13}
                              className={isLoadingInsights ? "animate-spin" : ""}
                              aria-hidden="true"
                            />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex-1 rounded-xl border border-slate-100 bg-white">
                      {isLoadingInsights ? (
                        <div className="divide-y divide-slate-100" aria-busy="true">
                          {[0, 1, 2].map((idx) => (
                            <div key={idx} className="flex items-start gap-2.5 px-3.5 py-3">
                              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-slate-200" />
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="h-3 w-4/5 animate-pulse rounded bg-slate-200" />
                                <div className="h-2.5 w-3/5 animate-pulse rounded bg-slate-100" />
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {displayedInsightItems.map((item, index) => (
                            <li
                              key={`${item.severity}-${index}`}
                              className="flex items-start gap-2.5 px-3.5 py-3"
                            >
                              <span
                                className={`mt-1.5 size-2 shrink-0 rounded-full ${
                                  item.severity === "negative"
                                    ? "bg-rose-500"
                                    : item.severity === "warning"
                                      ? "bg-amber-400"
                                      : "bg-emerald-500"
                                }`}
                                aria-hidden="true"
                              />
                              <p className="min-w-0 text-xs leading-relaxed text-muted">
                                <span className="font-extrabold text-ink">
                                  {item.headline}
                                </span>{" "}
                                {item.detail}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </Card>
                </div>
              </>
            ) : (
              <Card className="grid min-h-64 place-items-center text-center">
                <div>
                  <Ship size={30} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-ink">
                    Belum ada data riwayat pelayaran
                  </p>
                </div>
              </Card>
            )}
            </div>
          )}
        </div>
      </main>

      {scheduleModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/45 p-4 backdrop-blur-xs"
          onClick={() => setScheduleModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-modal-title"
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0">
                <h2
                  id="schedule-modal-title"
                  className="text-base font-extrabold text-ink"
                >
                  {scheduleModal.title}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-muted">
                  {scheduleModal.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScheduleModal(null)}
                aria-label="Tutup daftar jam berlayar"
                className="grid size-8 shrink-0 place-items-center rounded-full border border-slate-200 text-muted transition hover:bg-slate-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              {scheduleModal.trips.length > 0 ? (
                <ul className="space-y-2.5">
                  {scheduleModal.trips.map((trip) => (
                    <li
                      key={trip.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-ink">
                            {trip.id}
                          </span>
                          <StatusBadge status={trip.status} />
                        </div>
                        <span className="text-xs font-extrabold text-safe-700 tabular-nums">
                          {formatRupiah(trip.profit)}
                        </span>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="flex items-center gap-2 rounded-xl border border-emerald-200/70 bg-safe-50/70 px-3 py-2">
                          <Sunrise
                            size={15}
                            className="shrink-0 text-emerald-700"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold text-emerald-800">
                              Jam Berangkat
                            </p>
                            <p className="text-xs font-extrabold text-ink tabular-nums">
                              {trip.departure} WIB
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 rounded-xl border border-sky-200/70 bg-sky-50/70 px-3 py-2">
                          <Clock3
                            size={15}
                            className="shrink-0 text-ocean-dark"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold text-sky-900">
                              Jam Pulang
                            </p>
                            <p className="text-xs font-extrabold text-ink tabular-nums">
                              {trip.returnTime} WIB
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-muted">
                        <span>{trip.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trip.vessel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trip.zone}</span>
                        <span aria-hidden="true">·</span>
                        <span>Durasi {trip.duration}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="grid min-h-36 place-items-center text-center">
                  <div>
                    <Clock3
                      size={28}
                      className="mx-auto text-slate-300"
                      aria-hidden="true"
                    />
                    <p className="mt-2 text-sm font-bold text-ink">
                      Belum ada perjalanan pada rentang ini
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Daftar jam berangkat dan pulang akan muncul setelah ada riwayat yang sesuai.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
