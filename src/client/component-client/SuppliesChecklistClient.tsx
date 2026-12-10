"use client";

import {
  Anchor,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  Utensils,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import { useChecklist } from "@/client/component-client/ChecklistProvider";
import { CHECKLIST_GROUPS } from "@/lib/checklist";

const groupIcons = {
  supplies: Utensils,
  fishing: Anchor,
} as const;

const totalItems = CHECKLIST_GROUPS.reduce(
  (total, group) => total + group.items.length,
  0,
);

export default function SuppliesChecklistClient() {
  const { checkedItems, toggleItem, markAllReady } = useChecklist();

  const completedItems = checkedItems.filter(Boolean).length;
  const remainingItems = totalItems - completedItems;
  const progress = Math.round((completedItems / totalItems) * 100);
  const allReady = remainingItems === 0;

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<ClipboardCheck size={42} strokeWidth={1.8} />}
          title="Checklist Bekal"
          subtitle="Siapkan bekal dan alat tangkap sebelum kapal berangkat."
        />
      </Header>
      <main className="mx-auto w-full max-w-400 space-y-3 p-3 sm:p-4">
        <section
          className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]"
          aria-label="Ringkasan checklist"
        >
          <Card className="p-4 sm:p-5">
            <CardTitle icon={<ClipboardCheck size={21} />}>
              Persiapan sebelum berangkat
            </CardTitle>
            <p className="mb-4 text-sm text-muted">
              Periksa setiap perlengkapan dan tandai yang sudah siap.
            </p>
            <div className="mb-2 flex items-end justify-between gap-3">
              <p className="text-sm font-bold text-ink">
                {completedItems} dari {totalItems} item siap
              </p>
              <p className="text-sm font-extrabold text-ocean-dark">
                {progress}%
              </p>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-label="Progres checklist bekal"
              aria-valuemin={0}
              aria-valuemax={totalItems}
              aria-valuenow={completedItems}
            >
              <div
                className="h-full rounded-full bg-emerald-500 transition-[width]"
                style={{ width: `${progress}%` }}
              />
            </div>
          </Card>

          <aside
            className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:p-5 ${
              allReady
                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border-blue-200 bg-ocean-dark text-white"
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                  allReady
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-400/15 text-amber-200"
                }`}
              >
                {allReady ? (
                  <CheckCircle2 size={22} />
                ) : (
                  <CircleAlert size={22} />
                )}
              </span>
              <div>
                <h2 className="font-extrabold">
                  {allReady ? "Semua perlengkapan siap" : "Masih perlu diperiksa"}
                </h2>
                <p
                  className={`mt-1 text-sm ${
                    allReady ? "text-emerald-800" : "text-blue-100"
                  }`}
                >
                  {allReady
                    ? "Checklist lengkap. Anda siap melaut."
                    : `${remainingItems} item belum ditandai siap.`}
                </p>
              </div>
            </div>
            {!allReady && (
              <button
                type="button"
                onClick={markAllReady}
                className="min-h-10 rounded-lg bg-white px-4 py-2 text-sm font-bold text-ocean-dark transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Tandai semua siap
              </button>
            )}
          </aside>
        </section>

        <section
          className="grid gap-3 xl:grid-cols-2"
          aria-label="Daftar perlengkapan"
        >
          {CHECKLIST_GROUPS.map(({ category, title, items }) => {
            const Icon = groupIcons[category];
            const groupCompleted = items.filter(
              ({ index }) => checkedItems[index],
            ).length;

            return (
              <Card key={title} className="overflow-hidden p-0!">
                <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
                  <CardTitle icon={<Icon size={20} />}>{title}</CardTitle>
                  <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-ocean-dark">
                    {groupCompleted}/{items.length} siap
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 px-2 sm:px-3">
                  {items.map(({ index, label, description }) => {
                    const isChecked = checkedItems[index];

                    return (
                      <li key={label}>
                        <button
                          type="button"
                          aria-pressed={isChecked}
                          aria-label={`${label}: ${isChecked ? "siap" : "belum siap"}`}
                          onClick={() => toggleItem(index)}
                          className="flex min-h-19 w-full items-center gap-3 rounded-lg px-2 py-3 text-left transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ocean sm:px-3"
                        >
                          <span
                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                              isChecked
                                ? "bg-emerald-500 text-white"
                                : "border-2 border-slate-300"
                            }`}
                            aria-hidden="true"
                          >
                            {isChecked && <Check size={15} strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-ink">
                              {label}
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                              {description}
                            </span>
                          </span>
                          <span
                            className={`hidden shrink-0 rounded-full px-2 py-1 text-[10px] font-bold sm:inline ${
                              isChecked
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-800"
                            }`}
                          >
                            {isChecked ? "Siap" : "Perlu dicek"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            );
          })}
        </section>

        <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-950">
          <ClipboardCheck size={17} className="shrink-0 text-ocean" />
          <p>
            Checklist ini membantu memastikan bekal dan alat tangkap sudah siap
            sebelum kapal berangkat.
          </p>
        </div>
      </main>
    </div>
  );
}
