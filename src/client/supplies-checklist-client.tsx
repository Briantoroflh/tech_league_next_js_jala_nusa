"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  RotateCcw,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import { Card } from "@/client/components/card";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { useChecklist } from "@/client/checklist-provider";
import { CHECKLIST_GROUPS } from "@/client/lib/checklist";

const groupIcons = {
  supplies: Utensils,
  fishing: Anchor,
  safety: ShieldCheck,
} as const;

type FilterMode = "all" | "pending" | "ready";

type DisplayGroup = {
  category: "supplies" | "fishing" | "safety";
  title: string;
  items: Array<{
    key: string;
    label: string;
    description: string;
    isChecked: boolean;
    onToggle: () => void;
  }>;
};

export default function SuppliesChecklistClient() {
  const {
    checkedItems,
    toggleItem,
    markAllReady,
    resetChecklist,
    activeTrip,
    checklistItems,
    isSyncedWithServer,
    syncError,
    clearSyncError,
    toggleItemById,
  } = useChecklist();
  const [filter, setFilter] = useState<FilterMode>("all");

  const displayGroups: DisplayGroup[] = isSyncedWithServer
    ? (
        [
          {
            category: "supplies",
            title: "Bekal & BBM",
            code: "BEKAL",
            desc: "Perlengkapan logistik dan bahan bakar pelayaran.",
          },
          {
            category: "fishing",
            title: "Alat Tangkap",
            code: "ALAT_TANGKAP",
            desc: "Disesuaikan otomatis dengan target ikan pelayaran.",
          },
          {
            category: "safety",
            title: "Keselamatan",
            code: "KESELAMATAN",
            desc: "Perlengkapan wajib keselamatan di laut.",
          },
        ] as const
      )
        .map((group) => ({
          category: group.category,
          title: group.title,
          items: checklistItems
            .filter((item) => item.category === group.code)
            .map((item) => ({
              key: `db-${item.itemId}`,
              label: item.itemName,
              description: group.desc,
              isChecked: item.isChecked,
              onToggle: () => toggleItemById(item.itemId),
            })),
        }))
        .filter((group) => group.items.length > 0)
    : CHECKLIST_GROUPS.map((group) => ({
        category: group.category,
        title: group.title,
        items: group.items.map((item) => ({
          key: `local-${item.index}`,
          label: item.label,
          description: item.description,
          isChecked: Boolean(checkedItems[item.index]),
          onToggle: () => toggleItem(item.index),
        })),
      }));

  const totalItems = displayGroups.reduce(
    (total, group) => total + group.items.length,
    0,
  );
  const completedItems = displayGroups.reduce(
    (total, group) => total + group.items.filter((i) => i.isChecked).length,
    0,
  );
  const remainingItems = totalItems - completedItems;
  const progress =
    totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const allReady = totalItems > 0 && remainingItems === 0;

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<ClipboardCheck size={26} strokeWidth={2} />}
          title="Checklist Bekal"
          subtitle="Cek semua bekal dan alat tangkap sebelum kapal lepas tali."
        />
      </Header>

      <main className="mx-auto w-full max-w-360 space-y-5 p-4 sm:p-6">
        {syncError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800 sm:text-sm"
          >
            <span>{syncError}</span>
            <button
              type="button"
              onClick={clearSyncError}
              className="shrink-0 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-bold text-rose-800 hover:bg-rose-100"
            >
              Tutup
            </button>
          </div>
        )}

        {isSyncedWithServer && activeTrip && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-safe-50/70 px-4 py-2.5 text-xs font-semibold text-safe-700">
            <span>
              Tersinkronisasi dengan pelayaran aktif{" "}
              <strong className="font-extrabold">{activeTrip.tripCode}</strong> (
              {activeTrip.vesselName} → {activeTrip.targetZoneCode})
            </span>
            <Link
              href="/pelayaran"
              className="font-extrabold underline underline-offset-2"
            >
              Buka Pelayaran Aktif →
            </Link>
          </div>
        )}

        <section
          className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(290px,0.85fr)]"
          aria-label="Ringkasan checklist"
        >
          <Card className="flex flex-col justify-between p-4 sm:p-6">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 text-navy-700">
                    <ClipboardCheck size={20} aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-extrabold leading-tight text-slate-900 sm:text-lg">
                    Persiapan Berangkat
                  </h2>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-navy-50 px-2.5 py-1 text-xs font-extrabold text-navy-800 tabular-nums">
                  {progress}% Siap
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted sm:text-sm">
                Ketuk setiap barang di bawah ini saat sudah masuk ke atas kapal.
              </p>
            </div>

            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-ink sm:text-sm">
                  {completedItems} dari {totalItems} barang siap
                </p>
                {remainingItems > 0 ? (
                  <p className="shrink-0 whitespace-nowrap text-xs font-bold text-amber-700">
                    Kurang {remainingItems}
                  </p>
                ) : (
                  <p className="shrink-0 whitespace-nowrap text-xs font-bold text-safe-700">
                    Lengkap!
                  </p>
                )}
              </div>
              <div
                className="h-3 overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Progres checklist bekal"
                aria-valuemin={0}
                aria-valuemax={totalItems}
                aria-valuenow={completedItems}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    allReady ? "bg-safe-700" : "bg-safe-500"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Filter & Tombol Cepat */}
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div
                  className="grid w-full grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 sm:inline-flex sm:w-auto"
                  role="group"
                  aria-label="Filter daftar bekal"
                >
                  {(
                    [
                      { id: "all", label: `Semua (${totalItems})` },
                      { id: "pending", label: `Belum (${remainingItems})` },
                      { id: "ready", label: `Siap (${completedItems})` },
                    ] as const
                  ).map((opt) => {
                    const active = filter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter(opt.id)}
                        className={`min-h-9 rounded-xl px-2 py-1.5 text-[11px] font-bold transition sm:px-3 sm:text-xs ${
                          active
                            ? "bg-white text-navy-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {completedItems > 0 && (
                  <button
                    type="button"
                    onClick={resetChecklist}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Ulangi dari nol
                  </button>
                )}
              </div>
            </div>
          </Card>

          <aside
            className={`flex flex-col justify-between gap-4 rounded-3xl border p-5 shadow-sm sm:p-6 ${
              allReady
                ? "border-emerald-200 bg-safe-50 text-emerald-950"
                : "border-navy-800/30 bg-linear-to-br from-[#162f70] to-[#0f2152] text-white"
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-2xl ${
                  allReady
                    ? "bg-emerald-100 text-safe-700"
                    : "bg-amber-400/20 text-amber-200"
                }`}
              >
                {allReady ? (
                  <CheckCircle2 size={24} aria-hidden="true" />
                ) : (
                  <CircleAlert size={24} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold leading-snug">
                  {allReady
                    ? "Semua Barang Sudah Siap!"
                    : "Masih Ada Barang Belum Dicek"}
                </h2>
                <p
                  className={`mt-1 text-sm leading-relaxed ${
                    allReady ? "text-emerald-800" : "text-sky-100/90"
                  }`}
                >
                  {allReady
                    ? "Bekal dan alat tangkap sudah lengkap. Kapal siap merencanakan keberangkatan."
                    : `Tinggal ${remainingItems} barang lagi yang belum ditandai siap di atas kapal.`}
                </p>
              </div>
            </div>

            {allReady ? (
              <Link
                href="/perencana"
                className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105"
              >
                <span>Lanjut Rencanakan Melaut</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={markAllReady}
                className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-extrabold text-navy-900 transition hover:bg-navy-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                Tandai Semua Sudah Siap
              </button>
            )}
          </aside>
        </section>

        <section
          className="grid gap-4 xl:grid-cols-2"
          aria-label="Daftar perlengkapan"
        >
          {displayGroups.map(({ category, title, items }) => {
            const Icon = groupIcons[category];
            const groupCompleted = items.filter((item) => item.isChecked).length;
            const visibleItems = items.filter((item) => {
              if (filter === "pending") return !item.isChecked;
              if (filter === "ready") return item.isChecked;
              return true;
            });

            return (
              <Card key={title} className="overflow-hidden p-0!">
                <div className="flex items-center justify-between gap-3 border-b border-line bg-slate-50/70 px-4 py-3.5 sm:px-5">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-xl bg-navy-50 text-navy-700">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                      groupCompleted === items.length
                        ? "bg-safe-50 text-safe-700"
                        : "bg-navy-50 text-navy-800"
                    }`}
                  >
                    {groupCompleted}/{items.length} siap
                  </span>
                </div>

                {visibleItems.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm font-medium text-muted">
                    {filter === "pending"
                      ? `Semua barang di kelompok ${title} sudah siap.`
                      : `Belum ada barang yang ditandai siap di kelompok ${title}.`}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 p-2 sm:p-3">
                    {visibleItems.map((item) => {
                      const { key, label, description, isChecked, onToggle } = item;

                      return (
                        <li key={key}>
                          <button
                            type="button"
                            aria-pressed={isChecked}
                            aria-label={`${label}: ${isChecked ? "siap" : "belum siap"}`}
                            onClick={onToggle}
                            className={`flex min-h-18 w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ocean ${
                              isChecked
                                ? "bg-safe-50/45 hover:bg-safe-50/75"
                                : "hover:bg-slate-50"
                            }`}
                          >
                            <span
                              className={`grid size-7 shrink-0 place-items-center rounded-full transition ${
                                isChecked
                                  ? "bg-safe-700 text-white shadow-xs"
                                  : "border-2 border-slate-300 bg-white"
                              }`}
                              aria-hidden="true"
                            >
                              {isChecked && <Check size={16} strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={`block text-sm font-extrabold ${
                                  isChecked
                                    ? "text-slate-500 line-through"
                                    : "text-ink"
                                }`}
                              >
                                {label}
                              </span>
                              <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                                {description}
                              </span>
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                isChecked
                                  ? "bg-emerald-100 text-safe-700"
                                  : "bg-warn-50 text-amber-800"
                              }`}
                            >
                              {isChecked ? "Siap" : "Belum"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            );
          })}
        </section>
      </main>
    </div>
  );
}
