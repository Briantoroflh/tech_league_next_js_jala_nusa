import { Anchor, Check, ClipboardList, Info, Utensils } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import { CHECKLIST_GROUPS } from "@/lib/checklist";

const groupIcons = {
  supplies: Utensils,
  fishing: Anchor,
} as const;

export default function GearChecklist({
  checkedItems,
  onToggle,
}: {
  checkedItems: boolean[];
  onToggle: (index: number) => void;
}) {
  const completed = checkedItems.filter(Boolean).length;

  return (
    <Card>
      <CardTitle
        icon={<ClipboardList size={20} />}
        aside={
          <span className="text-xs font-bold text-emerald-700">
            Progress {completed} / {checkedItems.length}
          </span>
        }
      >
        Checklist Bekal &amp; Alat Tangkap
      </CardTitle>

      <div
        className="mb-3 h-1.5 overflow-hidden rounded-full bg-emerald-100"
        role="progressbar"
        aria-label="Kelengkapan perlengkapan"
        aria-valuemin={0}
        aria-valuemax={checkedItems.length}
        aria-valuenow={completed}
      >
        <div
          className="h-full rounded-full bg-emerald-500 transition-[width]"
          style={{ width: `${(completed / checkedItems.length) * 100}%` }}
        />
      </div>

      <div className="grid gap-x-3 sm:grid-cols-2">
        {CHECKLIST_GROUPS.map(({ category, title, items }, groupIndex) => {
          const Icon = groupIcons[category];

          return (
            <section
              key={title}
              className={
                groupIndex === 1
                  ? "border-t border-line pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0"
                  : ""
              }
            >
              <h3 className="mb-1.5 flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-1.5 text-[11px] font-bold text-ink">
                <Icon size={14} className="text-ocean" />
                {title}
              </h3>
              <ul className="space-y-0.5">
                {items.map(({ index, label }) => (
                  <li key={label}>
                    <button
                      type="button"
                      aria-pressed={checkedItems[index]}
                      aria-label={`${label}: ${checkedItems[index] ? "siap" : "belum siap"}`}
                      onClick={() => onToggle(index)}
                      className="flex w-full items-center gap-2 rounded px-1 py-1 text-left text-[11px] text-ink transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ocean"
                    >
                      {checkedItems[index] ? (
                        <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border-2 border-slate-300" />
                      )}
                      <span>{label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-2 text-[10px] font-medium text-blue-900">
        <Info size={15} className="shrink-0 text-blue-600" />
        Pastikan semua perlengkapan sudah lengkap sebelum melaut.
      </div>
    </Card>
  );
}
