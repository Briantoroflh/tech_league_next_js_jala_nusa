"use client";

import { useState } from "react";
import { ChevronRight, Clock3, Ship, TriangleAlert } from "lucide-react";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import ActiveTripCard from "@/client/component-ui/active-voyage/ActiveTripCard";
import GearChecklist from "@/client/component-ui/active-voyage/GearChecklist";
import RecentVoyages from "@/client/component-ui/active-voyage/RecentVoyages";
import ReturnCheckIn from "@/client/component-ui/active-voyage/ReturnCheckIn";
import VoyageProgress from "@/client/component-ui/active-voyage/VoyageProgress";
import { useChecklist } from "@/client/component-client/ChecklistProvider";

export default function ActiveVoyageClient() {
  const { checkedItems, toggleItem } = useChecklist();
  const [returnConfirmed, setReturnConfirmed] = useState(true);
  const [profit, setProfit] = useState("1.250.000");
  const [checkedIn, setCheckedIn] = useState(false);
  const [showAlertDetails, setShowAlertDetails] = useState(false);

  const updateProfit = (value: string) => {
    const digits = value.replace(/\D/g, "");
    setProfit(digits ? Number(digits).toLocaleString("id-ID") : "");
  };

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Ship size={26} strokeWidth={2} />}
          title="Pelayaran Aktif"
          subtitle="Pantau perjalanan kapal dan kelengkapan persiapan"
        />
        <div className="flex w-full flex-wrap items-center justify-start gap-2 sm:ml-auto sm:w-auto sm:justify-end sm:gap-3">
          <div className="flex items-center gap-2 rounded-full border border-emerald-200/15 bg-emerald-950/55 px-3 py-1.5 sm:min-w-45 sm:px-4">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.8)]" />
            <span className="min-w-0">
              <span className="block text-xs font-bold leading-tight sm:text-sm">
                Trip Aktif
              </span>
              <span className="block text-[10px] leading-tight text-blue-100/80 sm:text-xs">
                #JN-2026-041
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-full border border-blue-100/10 bg-blue-950/35 px-3 py-1.5 sm:min-w-37.5 sm:px-4">
            <Clock3 size={21} className="shrink-0 text-blue-100" />
            <span>
              <span className="block text-xs font-bold leading-tight sm:text-sm">
                04:30 WIB
              </span>
              <span className="block text-[10px] leading-tight text-blue-100/80 sm:text-xs">
                Berangkat
              </span>
            </span>
          </div>
        </div>
      </Header>
      <main className="mx-auto w-full max-w-400 space-y-3 p-3">
        <section className="grid gap-3 xl:grid-cols-[minmax(0,2.4fr)_minmax(270px,1fr)]">
          <ActiveTripCard />
          <VoyageProgress />
        </section>

        <section className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.9fr)_minmax(300px,1.05fr)]">
          <GearChecklist checkedItems={checkedItems} onToggle={toggleItem} />
          <ReturnCheckIn
            returnConfirmed={returnConfirmed}
            onReturnChange={setReturnConfirmed}
            profit={profit}
            onProfitChange={updateProfit}
            checkedIn={checkedIn}
            onConfirm={() => setCheckedIn(true)}
          />
          <RecentVoyages />
        </section>

        <aside
          className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2.5 text-[11px] text-orange-950 shadow-sm sm:gap-3"
          role="note"
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-orange-500 text-white">
            <TriangleAlert size={17} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              Peringatan: Jika kapal tidak melakukan check-in hingga 90 menit setelah estimasi pulang,
              sistem akan mengirim peringatan ke Grup Posko Dermaga dan menyimpan koordinat terakhir kapal.
            </p>
            {showAlertDetails && (
              <p className="mt-1 text-[10px] text-orange-900/80">
                Koordinat terakhir yang tercatat: -6.2345, 106.8031 · Sinyal terakhir diterima 10 menit lalu.
              </p>
            )}
          </div>
          <button
            type="button"
            aria-expanded={showAlertDetails}
            onClick={() => setShowAlertDetails((visible) => !visible)}
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-400 px-2.5 py-1.5 text-[10px] font-bold text-orange-950 transition hover:bg-orange-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-600"
          >
            {showAlertDetails ? "Tutup Detail" : "Lihat Detail"}
            <ChevronRight
              size={13}
              className={showAlertDetails ? "rotate-90 transition-transform" : "transition-transform"}
            />
          </button>
        </aside>
      </main>
    </div>
  );
}
