"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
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
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import { Card, CardTitle } from "@/client/component-ui/Card";
import headerImage from "@/assets/header.png";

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
  return (
    <div className="relative min-h-60 overflow-hidden rounded-xl border border-blue-100 bg-[#0e5e91] sm:min-h-64">
      <svg
        viewBox="0 0 640 360"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={`Peta rute pelayaran ${voyage.id} dari Dermaga ke ${voyage.region}`}
      >
        <defs>
          <linearGradient id="sea" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0d5f86" />
            <stop offset=".55" stopColor="#0876a5" />
            <stop offset="1" stopColor="#07598d" />
          </linearGradient>
          <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#6f9c5e" />
            <stop offset="1" stopColor="#294f44" />
          </linearGradient>
          <pattern id="water-lines" width="70" height="44" patternUnits="userSpaceOnUse">
            <path
              d="M5 13c12-6 23 6 36 0s20-5 28 0M-5 34c14-6 24 6 39 0s20-5 31 0"
              fill="none"
              stroke="#8bd0d6"
              strokeOpacity=".13"
              strokeWidth="2"
            />
          </pattern>
        </defs>
        <rect width="640" height="360" fill="url(#sea)" />
        <rect width="640" height="360" fill="url(#water-lines)" />
        <path
          d="M0 0h193l-21 39 24 26-38 27 26 34-39 26 19 36-32 31 17 34-43 30 10 77H0z"
          fill="url(#land)"
        />
        <path
          d="m22 13 38 24-9 31 40 22-18 29 36 24-17 39 34 19-17 31 29 28-14 40"
          fill="none"
          stroke="#c3bb81"
          strokeOpacity=".66"
          strokeWidth="4"
        />
        <path
          d="M160 285C236 248 252 195 321 209s81-51 138-81"
          fill="none"
          stroke="#fff"
          strokeDasharray="9 10"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <circle cx="160" cy="285" r="20" fill="#0878ef" />
        <path
          d="M160 272v26m-8-18 8-8 8 8m-16 13h16"
          fill="none"
          stroke="white"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3"
        />
        <path
          d="M459 120c-9 0-16 7-16 16 0 12 16 29 16 29s16-17 16-29c0-9-7-16-16-16Z"
          fill="#10b981"
        />
        <circle cx="459" cy="136" r="5" fill="white" />
        <text
          x="186"
          y="292"
          fill="white"
          fontSize="18"
          fontWeight="700"
          paintOrder="stroke"
          stroke="#102143"
          strokeWidth="4"
        >
          Dermaga
        </text>
      </svg>

      <div className="absolute left-3 top-3 flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <span className="grid h-8 w-8 place-items-center border-b border-line text-lg font-bold text-ink">
          +
        </span>
        <span className="grid h-8 w-8 place-items-center text-lg font-bold text-ink">
          −
        </span>
      </div>
      <span className="absolute bottom-3 right-3 rounded-full border border-white/30 bg-slate-950/45 px-3 py-1 text-[10px] font-semibold text-white">
        {voyage.zone} · {voyage.region}
      </span>
      <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white/90 px-2.5 py-1.5 text-[9px] font-semibold text-ink">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Aman
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          Waspada
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          Bahaya
        </span>
      </div>
    </div>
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
        className={`grid w-full grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
          selected
            ? "border-ocean bg-blue-50/80 shadow-sm"
            : "border-transparent hover:border-blue-100 hover:bg-slate-50"
        }`}
      >
        <span className="relative h-18 overflow-hidden rounded-lg bg-blue-100">
          <Image
            src={headerImage}
            alt=""
            fill
            sizes="76px"
            className="object-cover object-[70%_48%]"
          />
        </span>
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-extrabold text-ink">{voyage.id}</span>
            <StatusBadge status={voyage.status} />
          </span>
          <span className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-muted">
            <CalendarDays size={12} className="shrink-0 text-ocean" />
            {voyage.date} · {voyage.departure} – {voyage.returnTime} WIB
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted">
            <MapPin size={12} className="shrink-0 text-ocean" />
            {voyage.zone} · {voyage.region}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted">
            <Anchor size={12} className="shrink-0 text-ocean" />
            {voyage.catch}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <span className="text-right">
            <span className="block text-sm font-extrabold text-ink">
              {formatRupiah(voyage.profit)}
            </span>
            <span className="block text-[10px] text-muted">Profit Bersih</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-ocean-dark" />
        </span>
      </button>
    </li>
  );
}

export default function VoyageHistoryClient() {
  const [range, setRange] = useState("30");
  const [vessel, setVessel] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [selectedId, setSelectedId] = useState(voyages[0].id);
  const [copyMessage, setCopyMessage] = useState("");

  const filteredVoyages = useMemo(() => {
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
  }, [query, range, status, vessel]);

  const pageCount = Math.max(1, Math.ceil(filteredVoyages.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageVoyages = filteredVoyages.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const selectedVoyage =
    filteredVoyages.find((voyage) => voyage.id === selectedId) ??
    filteredVoyages[0];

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
          icon={<History size={42} strokeWidth={1.8} />}
          title="Riwayat Pelayaran"
          subtitle="Lihat riwayat perjalanan kapal dan hasilnya."
        />
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          <span className="flex items-center gap-1.5 rounded-full border border-emerald-100/20 bg-emerald-950/60 px-3 py-1.5 text-[10px] font-bold sm:px-4 sm:text-xs">
            <CheckCircle2 size={14} className="text-emerald-300" />
            Sistem Normal
          </span>
          <div className="flex items-center gap-2 px-1">
            <Clock3 size={19} className="text-blue-100" />
            <span>
              <span className="block text-[11px] font-bold leading-tight sm:text-xs">
                07:45 WIB
              </span>
              <span className="block text-[9px] leading-tight text-blue-100/75 sm:text-[10px]">
                Sen, 9 Des 2026
              </span>
            </span>
          </div>
        </div>
      </Header>
      <main className="mx-auto w-full max-w-400 space-y-3 p-3">
        <section
          aria-label="Filter riwayat pelayaran"
          className="grid gap-2 rounded-2xl border border-blue-100 bg-white/80 p-2 shadow-sm md:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_minmax(260px,1fr)]"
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
              placeholder="Cari nama kapal, zona, atau ID trip..."
              className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-muted"
            />
          </label>
        </section>

        <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,0.98fr)_minmax(0,1.02fr)]">
          <Card className="flex min-h-0 min-w-0 flex-col xl:min-h-150">
            <CardTitle
              icon={<ClipboardList size={21} />}
              aside={
                <span className="text-[11px] font-semibold text-muted">
                  Total {filteredVoyages.length} perjalanan
                </span>
              }
            >
              Daftar Riwayat Pelayaran
            </CardTitle>

            <div className="min-h-0 flex-1 overflow-y-auto">
              {pageVoyages.length > 0 ? (
                <ul className="space-y-1">
                  {pageVoyages.map((voyage) => (
                    <HistoryRow
                      key={voyage.id}
                      voyage={voyage}
                      selected={selectedVoyage?.id === voyage.id}
                      onSelect={() => {
                        setSelectedId(voyage.id);
                        setCopyMessage("");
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

          <div className="flex min-w-0 flex-col gap-3">
            {selectedVoyage ? (
              <>
                <Card className="min-w-0">
                  <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-line pb-2">
                    <CheckCircle2
                      size={22}
                      className="shrink-0 text-emerald-600"
                    />
                    <h2 className="min-w-0 flex-1 text-base font-extrabold text-ink">
                      Detail Pelayaran {selectedVoyage.id}
                    </h2>
                    <StatusBadge status={selectedVoyage.status} />
                  </div>
                  <dl className="grid grid-cols-2 gap-y-3 sm:grid-cols-4">
                    <div className="flex min-w-0 items-start gap-2 border-blue-100 pr-2 sm:border-r">
                      <Ship size={18} className="mt-0.5 shrink-0 text-ocean" />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted">Kapal</dt>
                        <dd className="text-xs font-bold text-ink">
                          {selectedVoyage.vessel}
                          <span className="block font-medium text-muted">
                            (Pak Budi)
                          </span>
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2 px-0 sm:px-3">
                      <MapPin
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted">Zona</dt>
                        <dd className="text-xs font-bold text-ink">
                          {selectedVoyage.zone}
                          <span className="block font-medium text-muted">
                            ({selectedVoyage.region})
                          </span>
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2 border-blue-100 pr-2 sm:border-l sm:px-3">
                      <Anchor
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted">Hasil Tangkapan</dt>
                        <dd className="text-xs font-bold text-ink">
                          {selectedVoyage.catch}
                        </dd>
                      </div>
                    </div>
                    <div className="flex min-w-0 items-start gap-2 border-blue-100 sm:border-l sm:pl-3">
                      <CalendarDays
                        size={18}
                        className="mt-0.5 shrink-0 text-ocean"
                      />
                      <div className="min-w-0">
                        <dt className="text-[10px] text-muted">Tanggal</dt>
                        <dd className="text-xs font-bold text-ink">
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

                <div className="grid min-w-0 gap-3 md:grid-cols-[minmax(0,1.65fr)_minmax(175px,0.9fr)]">
                  <VoyageMap voyage={selectedVoyage} />
                  <Card className="min-w-0">
                    <h3 className="mb-3 text-sm font-extrabold text-ink">
                      Ringkasan Hasil
                    </h3>
                    <dl className="space-y-3">
                      <div className="flex items-start gap-2.5">
                        <Waves size={19} className="mt-0.5 shrink-0 text-ocean" />
                        <div>
                          <dt className="text-[10px] text-muted">Jarak Tempuh</dt>
                          <dd className="text-xs font-bold text-ink">
                            ± {selectedVoyage.distance} km
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Clock3 size={19} className="mt-0.5 shrink-0 text-ocean" />
                        <div>
                          <dt className="text-[10px] text-muted">Durasi Melaut</dt>
                          <dd className="text-xs font-bold text-ink">
                            {selectedVoyage.duration}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-2.5">
                        <Fuel size={19} className="mt-0.5 shrink-0 text-ocean" />
                        <div>
                          <dt className="text-[10px] text-muted">
                            Konsumsi Solar
                          </dt>
                          <dd className="text-xs font-bold text-ink">
                            ± {selectedVoyage.fuel} Liter
                          </dd>
                        </div>
                      </div>
                    </dl>
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-600">
                        <TrendingUp size={21} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-medium text-emerald-900">
                          Profit Bersih
                        </p>
                        <p className="text-base font-extrabold leading-tight text-emerald-800">
                          {formatRupiah(selectedVoyage.profit)}
                        </p>
                      </div>
                      <TrendingUp
                        size={18}
                        className="shrink-0 text-emerald-600"
                      />
                    </div>
                  </Card>
                </div>

                <div className="grid gap-3 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                  <Card className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-ink">
                        Checklist yang Digunakan
                      </h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-extrabold text-emerald-800">
                        <CheckCircle2 size={14} />
                        100%
                      </span>
                    </div>
                    <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
                      {checklistItems.map((item) => (
                        <li
                          key={item}
                          className="flex items-center gap-1.5 text-[10px] font-medium text-ink"
                        >
                          <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                            <Check size={11} strokeWidth={3} />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card className="min-w-0">
                    <h3 className="mb-2 text-xs font-extrabold text-ink">
                      Laporan &amp; Notifikasi
                    </h3>
                    <div className="flex items-start gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sky-500 text-white">
                        <FileText size={17} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold leading-snug text-ink">
                          Laporan terkirim ke Grup Posko Dermaga
                        </p>
                        <span className="mt-1 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
                          {selectedVoyage.date}, 13:00 WIB
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={copyVoyageSummary}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-2 py-2 text-[10px] font-bold text-ocean-dark transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                    >
                      <Copy size={15} />
                      Salin Info untuk WA Keluarga
                    </button>
                    <p
                      aria-live="polite"
                      className="mt-1 min-h-3 text-[9px] text-muted"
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
