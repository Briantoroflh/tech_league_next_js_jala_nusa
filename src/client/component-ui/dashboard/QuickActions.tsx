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
    tone: "bg-blue-100 text-blue-700 hover:bg-blue-200",
  },
  {
    label: "Lihat\nPelayaran Aktif",
    href: "/pelayaran-aktif",
    Icon: Ship,
    tone: "bg-violet-100 text-violet-700 hover:bg-violet-200",
  },
  {
    label: "Cek Checklist",
    href: "/supplies-checklist",
    Icon: ClipboardCheck,
    tone: "bg-emerald-100 text-emerald-700 hover:bg-emerald-200",
  },
  {
    label: "Lihat Riwayat",
    href: "/riwayat",
    Icon: History,
    tone: "bg-orange-100 text-orange-700 hover:bg-orange-200",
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
            className={`flex min-h-22 flex-col items-center justify-center gap-2 rounded-lg px-2 py-2 text-center text-[11px] font-bold leading-tight transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${tone}`}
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
