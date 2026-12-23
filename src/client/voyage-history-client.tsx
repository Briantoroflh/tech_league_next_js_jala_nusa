"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Anchor,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ClipboardList,
  Copy,
  FileText,
  Fuel,
  History,
  MapPin,
  Search,
  Ship,
  TrendingUp,
  Waves,
} from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { Card, CardTitle } from "@/client/components/card";
import BoatIllustration from "@/client/components/boat-illustration";
import { CartoonRoutePinMap } from "@/client/components/map/cartoon-zone-map";
import { DEMO_PORT, demoZones } from "@/client/lib/demo-data";
import {
  fetchTripDetail,
  fetchTripsList,
  type TripDetailData,
  type TripListItem,
} from "@/client/lib/trips-api";
import { useWorkspaceTime } from "@/client/workspace-time-provider";

type VoyageStatus = "Selesai" | "Terlambat";

type Voyage = {
  id: string;
  status: VoyageStatus;
  vessel: string;
  date: string;
  daysAgo: number;
  departure: string;
  returnTime: string;
  zone: string;
  region: string;
  catch: string;
  profit: number;
  distance: number;
  duration: string;
  fuel: number;
};

const voyages: Voyage[] = [
  {
    id: "#JN-2026-041",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "9 Des 2026",
    daysAgo: 0,
    departure: "04:30",
    returnTime: "12:45",
    zone: "Zona B",
    region: "Teluk Timur",
    catch: "Tongkol & Cakalang",
    profit: 1280000,
    distance: 32,
    duration: "8j 15m",
    fuel: 65,
  },
  {
    id: "#JN-2026-039",
    status: "Terlambat",
    vessel: "KM Bahari 02",
    date: "3 Des 2026",
    daysAgo: 6,
    departure: "05:10",
    returnTime: "13:20",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri",
    profit: 850000,
    distance: 28,
    duration: "8j 10m",
    fuel: 59,
  },
  {
    id: "#JN-2026-038",
    status: "Selesai",
    vessel: "KM Sinar Laut",
    date: "1 Des 2026",
    daysAgo: 8,
    departure: "04:45",
    returnTime: "11:30",
    zone: "Zona A",
    region: "Teluk Timur",
    catch: "Kembung",
    profit: 1100000,
    distance: 30,
    duration: "6j 45m",
    fuel: 52,
  },
  {
    id: "#JN-2026-037",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "28 Nov 2026",
    daysAgo: 11,
    departure: "05:20",
    returnTime: "12:10",
    zone: "Zona B",
    region: "Laut Jawa",
    catch: "Cakalang",
    profit: 950000,
    distance: 26,
    duration: "6j 50m",
    fuel: 55,
  },
  {
    id: "#JN-2026-036",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "25 Nov 2026",
    daysAgo: 14,
    departure: "06:00",
    returnTime: "13:15",
    zone: "Zona D",
    region: "Laut Selatan",
    catch: "Tongkol",
    profit: 1170000,
    distance: 35,
    duration: "7j 15m",
    fuel: 68,
  },
  {
    id: "#JN-2026-035",
    status: "Terlambat",
    vessel: "KM Sinar Laut",
    date: "19 Nov 2026",
    daysAgo: 20,
    departure: "04:50",
    returnTime: "14:10",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri & Tongkol",
    profit: 1420000,
    distance: 39,
    duration: "9j 20m",
    fuel: 72,
  },
  {
    id: "#JN-2026-034",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "17 Nov 2026",
    daysAgo: 22,
    departure: "05:15",
    returnTime: "11:50",
    zone: "Zona A",
    region: "Teluk Timur",
    catch: "Kembung",
    profit: 780000,
    distance: 24,
    duration: "6j 35m",
    fuel: 48,
  },
  {
    id: "#JN-2026-033",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "12 Nov 2026",
    daysAgo: 27,
    departure: "04:40",
    returnTime: "12:00",
    zone: "Zona B",
    region: "Teluk Timur",
    catch: "Tongkol & Cakalang",
    profit: 1320000,
    distance: 33,
    duration: "7j 20m",
    fuel: 62,
  },
  {
    id: "#JN-2026-032",
    status: "Selesai",
    vessel: "KM Sinar Laut",
    date: "5 Nov 2026",
    daysAgo: 34,
    departure: "05:35",
    returnTime: "12:40",
    zone: "Zona D",
    region: "Laut Selatan",
    catch: "Cakalang",
    profit: 1040000,
    distance: 31,
    duration: "7j 05m",
    fuel: 61,
  },
  {
    id: "#JN-2026-031",
    status: "Selesai",
    vessel: "KM Bahari 02",
    date: "28 Okt 2026",
    daysAgo: 42,
    departure: "04:55",
    returnTime: "11:25",
    zone: "Zona C",
    region: "Laut Jawa",
    catch: "Tenggiri",
    profit: 920000,
    distance: 27,
    duration: "6j 30m",
    fuel: 54,
  },
];

const PAGE_SIZE_OPTIONS = [5, 10];
const checklistItems = [
  "Bekal & minuman",
  "Es batu",
  "Bahan bakar",
  "Alat tangkap",
  "P3K",
];

function formatRupiah(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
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

function VoyageMap({ voyage }: { voyage: Voyage }) {
  const zoneMatch = demoZones.find((z) => voyage.zone.includes(z.id)) ?? demoZones[1];
  return (
    <CartoonRoutePinMap
      portLatLng={DEMO_PORT.latLng}
      targetLatLng={zoneMatch.latLng}
      targetLabel={`${voyage.zone} (${voyage.catch})`}
      showRoute={true}
      statusColor={voyage.status === "Selesai" ? "#16a34a" : "#f59e0b"}
      badgeText={`${voyage.zone} · ${voyage.region}`}
      className="min-h-60 w-full rounded-2xl sm:min-h-64"
    />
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
  const [range, setRange] = useState("all");
  const [vessel, setVessel] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [selectedId, setSelectedId] = useState(voyages[0].id);
  const [copyMessage, setCopyMessage] = useState("");
  const [apiTrips, setApiTrips] = useState<TripListItem[] | null>(null);
  const [apiTotalItems, setApiTotalItems] = useState<number>(0);
  const [apiTotalPages, setApiTotalPages] = useState<number>(1);
  const [selectedDetail, setSelectedDetail] = useState<TripDetailData | null>(
    null,
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const mapApiItemToVoyage = (item: TripListItem): Voyage => {
    const dep = new Date(item.plannedDepartureAt);
    const ret = new Date(item.actualReturnAt ?? item.estimatedReturnAt);
    const daysAgo = Math.max(
      0,
      Math.floor((Date.now() - dep.getTime()) / 86_400_000),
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
      date: dateFormatter.format(dep),
      daysAgo,
      departure: timeFormatter.format(dep),
      returnTime: timeFormatter.format(ret),
      zone: item.targetZoneCode,
      region: item.targetZoneName,
      catch: item.targetFishes.length > 0 ? item.targetFishes.join(" & ") : "Campuran",
      profit: item.actualProfit ?? item.estimatedNetProfit,
      distance: Math.round(item.distanceKm),
      duration: item.durationLabel,
      fuel: Math.round(item.fuelLiters),
    };
  };

  useEffect(() => {
    let active = true;
    setIsLoadingHistory(true);
    const apiStatus =
      status === "Selesai"
        ? "COMPLETED"
        : status === "Terlambat"
          ? "OVERDUE"
          : undefined;
    const apiRange =
      range === "30" || range === "90" ? range : "all";

    fetchTripsList({
      range: apiRange,
      status: apiStatus,
      q: query.trim() || undefined,
      page,
      pageSize,
    })
      .then((res) => {
        if (!active) return;
        setApiTrips(res.items);
        setApiTotalItems(res.pagination.totalItems);
        setApiTotalPages(res.pagination.totalPages);
        if (res.items.length > 0) {
          setSelectedId(res.items[0].tripCode);
        }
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
  }, [range, status, query, page, pageSize]);

  const useServerData = apiTrips !== null && apiTrips.length > 0;

  useEffect(() => {
    if (!useServerData || !apiTrips) {
      setSelectedDetail(null);
      return;
    }
    const match = apiTrips.find((t) => t.tripCode === selectedId) ?? apiTrips[0];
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
      const mapped = apiTrips.map(mapApiItemToVoyage);
      return vessel === "all"
        ? mapped
        : mapped.filter((v) => v.vessel === vessel);
    }

    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID");

    return voyages.filter((voyage) => {
      const matchesRange = range === "all" || voyage.daysAgo <= Number(range);
      const matchesVessel = vessel === "all" || voyage.vessel === vessel;
      const matchesStatus = status === "all" || voyage.status === status;
      const matchesQuery =
        !normalizedQuery ||
        `${voyage.id} ${voyage.vessel} ${voyage.zone} ${voyage.region} ${voyage.catch}`
          .toLocaleLowerCase("id-ID")
          .includes(normalizedQuery);

      return matchesRange && matchesVessel && matchesStatus && matchesQuery;
    });
  }, [useServerData, apiTrips, query, range, status, vessel]);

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
  const selectedVoyage =
    filteredVoyages.find((voyage) => voyage.id === selectedId) ??
    filteredVoyages[0];
  const displayTotalCount = useServerData ? apiTotalItems : filteredVoyages.length;

  const totalProfit = useMemo(
    () => filteredVoyages.reduce((sum, item) => sum + item.profit, 0),
    [filteredVoyages],
  );
  const onTimeCount = useMemo(
    () => filteredVoyages.filter((item) => item.status === "Selesai").length,
    [filteredVoyages],
  );

  const updateFilter = (update: () => void) => {
    update();
    setPage(1);
    setCopyMessage("");
  };

  const copyVoyageSummary = async () => {
    if (!selectedVoyage) return;

    const summary = [
      `Riwayat pelayaran ${selectedVoyage.id}`,
      `${selectedVoyage.vessel} · ${selectedVoyage.date}`,
      `${selectedVoyage.zone} - ${selectedVoyage.region}`,
      `Hasil: ${selectedVoyage.catch}`,
      `Profit bersih: ${formatRupiah(selectedVoyage.profit)}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      setCopyMessage("Info pelayaran berhasil disalin.");
    } catch {
      setCopyMessage("Gagal menyalin info. Coba salin kembali.");
    }
  };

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
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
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
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-sm shadow-slate-900/5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700">
              <CheckCircle2 size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">Pulang Tepat Waktu</p>
              <p className="text-lg font-extrabold text-ink tabular-nums">
                {onTimeCount} dari {filteredVoyages.length}
              </p>
            </div>
          </div>
        </section>

        <section
          aria-label="Filter riwayat pelayaran"
          className="grid gap-2.5 rounded-3xl border border-slate-200/90 bg-white p-3 shadow-sm shadow-slate-900/5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]"
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2">
              <CalendarDays size={17} className="shrink-0 text-ocean" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-muted">
                  Rentang Waktu
                </span>
                <select
                  aria-label="Rentang waktu"
                  value={range}
                  onChange={(event) =>
                    updateFilter(() => setRange(event.target.value))
                  }
                  className="w-full bg-transparent text-xs font-bold text-ink outline-none"
                >
                  <option value="30">30 Hari Terakhir</option>
                  <option value="90">90 Hari Terakhir</option>
                  <option value="all">Semua Waktu</option>
                </select>
              </span>
            </label>

            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2">
              <Ship size={17} className="shrink-0 text-ocean" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-muted">
                  Kapal
                </span>
                <select
                  aria-label="Kapal"
                  value={vessel}
                  onChange={(event) =>
                    updateFilter(() => setVessel(event.target.value))
                  }
                  className="w-full bg-transparent text-xs font-bold text-ink outline-none"
                >
                  <option value="all">Semua Kapal</option>
                  <option value="KM Bahari 02">KM Bahari 02</option>
                  <option value="KM Sinar Laut">KM Sinar Laut</option>
                </select>
              </span>
            </label>

            <label className="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2">
              <CheckCircle2 size={17} className="shrink-0 text-ocean" />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-medium text-muted">
                  Status
                </span>
                <select
                  aria-label="Status"
                  value={status}
                  onChange={(event) =>
                    updateFilter(() => setStatus(event.target.value))
                  }
                  className="w-full bg-transparent text-xs font-bold text-ink outline-none"
                >
                  <option value="all">Semua Status</option>
                  <option value="Selesai">Selesai</option>
                  <option value="Terlambat">Terlambat</option>
                </select>
              </span>
            </label>
          </div>

          <label className="flex min-w-0 items-center gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2.5 focus-within:border-ocean focus-within:ring-2 focus-within:ring-blue-100">
            <Search size={18} className="shrink-0 text-ocean-dark" />
            <input
              aria-label="Cari riwayat pelayaran"
              value={query}
              onChange={(event) =>
                updateFilter(() => setQuery(event.target.value))
              }
              placeholder="Cari nama kapal, zona, atau ikan..."
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-ink outline-none placeholder:text-muted"
            />
          </label>
        </section>

        <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,0.98fr)_minmax(0,1.02fr)] xl:items-start">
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
                        setCopyMessage("");
                        if (window.innerWidth < 1280) {
                          detailRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                        }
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

          <div ref={detailRef} className="flex min-w-0 scroll-mt-4 flex-col gap-4">
            {selectedVoyage ? (
              <>
                <Card className="min-w-0 p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-line pb-2.5">
                    <CheckCircle2
                      size={22}
                      className="shrink-0 text-emerald-600"
                    />
                    <h2 className="min-w-0 flex-1 text-base font-extrabold text-ink">
                      Rincian Perjalanan {selectedVoyage.id}
                    </h2>
                    <StatusBadge status={selectedVoyage.status} />
                  </div>
                  <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="flex min-w-0 items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <Ship size={18} className="mt-0.5 shrink-0 text-ocean" />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted">Kapal</dt>
                        <dd className="text-xs font-extrabold text-ink">
                          {selectedVoyage.vessel}
                          <span className="block font-medium text-muted">
                            Pak Budi
                          </span>
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <MapPin
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted">Zona</dt>
                        <dd className="text-xs font-extrabold text-ink">
                          {selectedVoyage.zone}
                          <span className="block font-medium text-muted">
                            {selectedVoyage.region}
                          </span>
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <Anchor
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted">Hasil Ikan</dt>
                        <dd className="text-xs font-extrabold text-ink">
                          {selectedVoyage.catch}
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                      <CalendarDays
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted">Tanggal</dt>
                        <dd className="text-xs font-extrabold text-ink">
                          {selectedVoyage.date}
                          <span className="block font-medium text-muted">
                            {selectedVoyage.departure} –{" "}
                            {selectedVoyage.returnTime}
                          </span>
                        </dd>
                      </div>
                    </div>
                  </dl>
                </Card>

                <div className="grid min-w-0 gap-4 md:grid-cols-[minmax(0,1.35fr)_minmax(220px,0.9fr)]">
                  <VoyageMap voyage={selectedVoyage} />
                  <Card className="flex min-w-0 flex-col justify-between p-4 sm:p-5">
                    <div>
                      <h3 className="mb-3 text-sm font-extrabold text-ink">
                        Ringkasan Hasil
                      </h3>
                      <dl className="space-y-3">
                        <div className="flex items-start gap-2.5">
                          <Waves size={18} className="mt-0.5 shrink-0 text-ocean" />
                          <div className="min-w-0">
                            <dt className="text-[11px] font-medium text-muted">
                              Jarak Tempuh
                            </dt>
                            <dd className="text-xs font-extrabold text-ink">
                              ± {selectedVoyage.distance} km
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Clock3 size={18} className="mt-0.5 shrink-0 text-ocean" />
                          <div className="min-w-0">
                            <dt className="text-[11px] font-medium text-muted">
                              Durasi Melaut
                            </dt>
                            <dd className="text-xs font-extrabold text-ink">
                              {selectedVoyage.duration}
                            </dd>
                          </div>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Fuel size={18} className="mt-0.5 shrink-0 text-ocean" />
                          <div className="min-w-0">
                            <dt className="text-[11px] font-medium text-muted">
                              Pemakaian Solar
                            </dt>
                            <dd className="text-xs font-extrabold text-ink">
                              ± {selectedVoyage.fuel} Liter
                            </dd>
                          </div>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-4 overflow-hidden rounded-2xl border border-emerald-200 bg-safe-50 p-3.5">
                      <div className="flex items-center gap-2 text-emerald-900">
                        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600">
                          <TrendingUp size={15} />
                        </span>
                        <p className="text-xs font-bold">Untung Bersih</p>
                      </div>
                      <p className="mt-1.5 whitespace-nowrap text-lg font-extrabold tracking-tight text-safe-700 tabular-nums sm:text-xl">
                        {formatRupiah(selectedVoyage.profit)}
                      </p>
                    </div>
                  </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <Card className="min-w-0 p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-ink">
                        Bekal yang Dicek
                      </h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                        <CheckCircle2 size={13} />
                        Lengkap
                      </span>
                    </div>
                    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(selectedDetail && selectedDetail.checklist.length > 0
                        ? selectedDetail.checklist.map((item) => ({
                            key: String(item.itemId),
                            label: item.itemName,
                            checked: item.isChecked,
                          }))
                        : checklistItems.map((item) => ({
                            key: item,
                            label: item,
                            checked: true,
                          }))
                      ).map((item) => (
                        <li
                          key={item.key}
                          className="flex items-center gap-2 text-xs font-semibold text-ink"
                        >
                          <span
                            className={`grid size-4.5 shrink-0 place-items-center rounded-full text-white ${
                              item.checked ? "bg-emerald-500" : "bg-slate-300"
                            }`}
                          >
                            <Check size={11} strokeWidth={3} />
                          </span>
                          {item.label}
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="min-w-0 p-4 sm:p-5">
                    <h3 className="mb-2.5 text-sm font-extrabold text-ink">
                      Kabar ke Posko &amp; Keluarga
                    </h3>
                    <div className="flex items-start gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-500 text-white">
                        <FileText size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold leading-snug text-ink">
                          Sudah dilaporkan ke Grup Posko Dermaga
                        </p>
                        <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                          {selectedVoyage.date}, 13:00 WIB
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={copyVoyageSummary}
                      className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-safe-50 px-3 py-2 text-xs font-extrabold text-safe-700 transition hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                    >
                      <Copy size={15} />
                      Salin Info untuk WA Keluarga
                    </button>
                    <p
                      aria-live="polite"
                      className="mt-1.5 min-h-4 text-[11px] font-semibold text-safe-700"
                    >
                      {copyMessage}
                    </p>
                  </Card>
                </div>
              </>
            ) : (
              <Card className="grid min-h-64 place-items-center text-center">
                <div>
                  <Ship size={30} className="mx-auto text-slate-300" />
                  <p className="mt-3 text-sm font-bold text-ink">
                    Pilih pelayaran untuk melihat detail
                  </p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
