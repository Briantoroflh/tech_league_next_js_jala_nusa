import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Compass,
  History,
  Ship,
  Zap,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

const actions = [
  {
    label: "Rencanakan\nMelaut",
    href: "/planner",
    Icon: Compass,
    tone: "border border-navy-200/80 bg-navy-50 text-navy-800 hover:bg-navy-100",
  },
  {
    label: "Lihat\nPelayaran Aktif",
    href: "/pelayaran-aktif",
    Icon: Ship,
    tone: "border border-sky-200/80 bg-sky-50 text-sky-800 hover:bg-sky-100",
  },
  {
    label: "Cek Checklist",
    href: "/supplies-checklist",
    Icon: ClipboardCheck,
    tone: "border border-emerald-200/80 bg-safe-50 text-safe-700 hover:bg-emerald-100",
  },
  {
    label: "Lihat Riwayat",
    href: "/riwayat",
    Icon: History,
    tone: "border border-amber-200/80 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
];

export default function QuickActions() {
  return (
    <Card className="min-w-0">
      <CardTitle icon={<Zap size={20} className="text-amber-500" />}>
        Aksi Cepat
      </CardTitle>
      <div className="grid grid-cols-2 gap-2">
        {actions.map(({ label, href, Icon, tone }) => (
          <Link
            key={label}
            href={href}
            className={`flex min-h-22 flex-col items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-center text-[11px] font-bold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 ${tone}`}
          >
            <Icon size={27} strokeWidth={2.2} />
            <span>
              {label.split("\n").map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </span>
            <ArrowRight size={12} className="sr-only" />
          </Link>
        ))}
      </div>
    </Card>
  );
}
