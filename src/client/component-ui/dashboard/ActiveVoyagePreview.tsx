import Link from "next/link";
import {
  ArrowRight,
  Clock3,
  Fish,
  MapPin,
  Ship,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import BoatIllustration from "@/client/component-ui/BoatIllustration";

export default function ActiveVoyagePreview() {
  return (
    <Card className="min-w-0">
      <CardTitle
        icon={<Ship size={20} />}
        aside={
          <Link
            href="/pelayaran-aktif"
            className="flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-ocean-dark transition hover:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            Lihat Semua <ArrowRight size={13} />
          </Link>
        }
      >
        Pelayaran Aktif
      </CardTitle>

      <div className="grid gap-3 sm:grid-cols-[minmax(120px,136px)_minmax(0,1fr)] xl:grid-cols-[minmax(120px,136px)_minmax(150px,1fr)_90px_minmax(135px,0.9fr)]">
        <BoatIllustration
          className="h-34.5 w-full"
          alt="Ilustrasi KM Bahari 02 sedang berlayar"
        />

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-extrabold text-ink">KM Bahari 02</h3>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-bold text-emerald-800">
              Sedang Berlayar
            </span>
          </div>
          <ul className="mt-2 space-y-2 text-[10px] font-medium text-ink">
            <li className="flex items-center gap-2">
              <MapPin size={14} className="shrink-0 text-ocean" />
              Zona B – Teluk Timur
            </li>
            <li className="flex items-center gap-2">
              <Fish size={14} className="shrink-0 text-ocean" />
              Tongkol &amp; Cakalang
            </li>
            <li className="flex items-center gap-2">
              <Clock3 size={14} className="shrink-0 text-ocean" />
              Berangkat: 04:30 WIB (9 Des)
            </li>
          </ul>
        </div>

        <div className="relative mx-auto grid h-22 w-22 place-items-center">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="42" fill="none" stroke="#dce6f5" strokeWidth="9" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="#10b981"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray="171.6 263.9"
            />
          </svg>
          <span className="text-lg font-extrabold text-ink">65%</span>
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-3 border-t border-line pt-2 sm:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:pl-3 xl:pt-0">
          <div className="flex items-start gap-2">
            <Clock3 size={17} className="mt-0.5 shrink-0 text-ocean" />
            <div>
              <p className="text-[10px] text-muted">Estimasi Pulang</p>
              <p className="text-sm font-extrabold leading-tight text-ink">12:30 WIB</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <MapPin size={17} className="mt-0.5 shrink-0 text-ocean" />
            <div>
              <p className="text-[10px] text-muted">Last Known GPS</p>
              <p className="text-[10px] font-bold leading-tight text-ink">-6.2345, 106.8031</p>
            </div>
          </div>
          <Link
            href="/pelayaran-aktif"
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-navy-200 bg-navy-50 px-3 py-2 text-[11px] font-bold text-navy-800 transition hover:bg-navy-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700 sm:ml-auto sm:w-auto sm:px-2.5 sm:py-1.5 sm:text-[10px]"
          >
            Lihat Detail <ArrowRight size={12} />
          </Link>
        </div>
      </div>
    </Card>
  );
}
