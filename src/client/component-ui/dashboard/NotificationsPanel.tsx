import Link from "next/link";
import { ArrowRight, Bell, CloudSun, Fish, Ship } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

const notifications = [
  {
    time: "07:20",
    message: "Harga ikan Tongkol naik 8% di TPI Muara Baru",
    category: "Info",
    tone: "bg-orange-100 text-orange-700",
    dot: "bg-amber-400 ring-amber-100",
    Icon: Fish,
  },
  {
    time: "06:45",
    message: "Peringatan cuaca: gelombang mulai meningkat di Zona C",
    category: "Cuaca",
    tone: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500 ring-blue-100",
    Icon: CloudSun,
  },
  {
    time: "Kemarin",
    message: "KM Mina Jaya telah kembali dengan selamat",
    category: "Selesai",
    tone: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500 ring-emerald-100",
    Icon: Ship,
  },
];

export default function NotificationsPanel() {
  return (
    <Card className="min-w-0">
      <CardTitle
        icon={<Bell size={20} />}
        aside={
          <Link
            href="/pelayaran-aktif"
            className="flex items-center gap-1 text-[10px] font-bold text-ocean transition hover:text-ocean-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            Lihat Semua <ArrowRight size={12} />
          </Link>
        }
      >
        Notifikasi Terbaru
      </CardTitle>

      <ol className="relative ml-2 border-l-2 border-blue-100">
        {notifications.map(({ time, message, category, tone, dot, Icon }) => (
          <li key={time} className="relative grid grid-cols-[48px_minmax(0,1fr)_auto] items-start gap-2 pb-3 pl-4 last:pb-0">
            <span className={`absolute -left-1.75 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white ring-2 ${dot}`} />
            <time className="text-[9px] font-semibold text-ocean-dark">{time}</time>
            <p className="flex items-start gap-1.5 text-[10px] font-medium leading-tight text-ink">
              <Icon size={13} className="mt-0.5 shrink-0 text-ocean" />
              {message}
            </p>
            <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold ${tone}`}>
              {category}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
