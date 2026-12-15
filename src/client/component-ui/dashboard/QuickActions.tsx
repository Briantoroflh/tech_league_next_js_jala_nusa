"use client";

import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  History,
  Ship,
} from "lucide-react";
import { useChecklist } from "@/client/component-client/ChecklistProvider";

export default function QuickActions() {
  const { checkedItems } = useChecklist();
  const readyCount = checkedItems.filter(Boolean).length;
  const totalCount = checkedItems.length;

  const actions = [
    {
      step: "1",
      label: "Hitung Modal & Ikan",
      hint: "Atur solar & es, AI carikan zona aman",
      href: "/planner",
      Icon: Compass,
      cardTone: "border-orange-200 bg-orange-50/70 hover:bg-orange-100/70",
      badgeTone: "bg-[#ff6d00] text-[#0e1636]",
      iconTone: "bg-white text-[#c2410c]",
    },
    {
      step: "2",
      label: `Cek Bekal (${readyCount}/${totalCount})`,
      hint: "Pastikan P3K, radio, air & es siap",
      href: "/supplies-checklist",
      Icon: ClipboardCheck,
      cardTone: "border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/60",
      badgeTone: "bg-emerald-600 text-white",
      iconTone: "bg-white text-emerald-700",
    },
    {
      step: "3",
      label: "Lapor Pulang & GPS",
      hint: "Kabari Posko Dermaga saat bersandar",
      href: "/pelayaran-aktif",
      Icon: Ship,
      cardTone: "border-sky-200 bg-sky-50/65 hover:bg-sky-100/70",
      badgeTone: "bg-navy-700 text-white",
      iconTone: "bg-white text-navy-700",
    },
    {
      step: "4",
      label: "Catatan Untung Saya",
      hint: "Lihat hasil tangkapan bulan ini",
      href: "/riwayat",
      Icon: History,
      cardTone: "border-slate-200 bg-white hover:bg-slate-50",
      badgeTone: "bg-slate-800 text-white",
      iconTone: "bg-slate-100 text-slate-700",
    },
  ];

  return (
    <section aria-label="Menu utama langkah demi langkah">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {actions.map(
          ({ step, label, hint, href, Icon, cardTone, badgeTone, iconTone }) => (
            <Link
              key={step}
              href={href}
              className={`group flex min-h-20 items-center gap-3 rounded-2xl border px-3.5 py-3 shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${cardTone}`}
            >
              <span
                className={`relative grid size-11 shrink-0 place-items-center rounded-xl shadow-xs ${iconTone}`}
              >
                <Icon className="size-5.5" strokeWidth={2.2} aria-hidden="true" />
                <span
                  className={`absolute -left-1.5 -top-1.5 grid size-5 place-items-center rounded-full text-[10px] font-extrabold shadow-xs ${badgeTone}`}
                >
                  {step}
                </span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-1 text-xs font-extrabold text-ink sm:text-[13px]">
                  <span className="truncate">{label}</span>
                  <ArrowRight
                    className="size-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-navy-700"
                    aria-hidden="true"
                  />
                </span>
                <span className="mt-0.5 block text-[11px] font-medium leading-snug text-slate-600">
                  {hint}
                </span>
              </span>
            </Link>
          ),
        )}
      </div>
    </section>
  );
}
