import {
  CalendarDays,
  Clock3,
  ExternalLink,
  Fish,
  MapPin,
  Radio,
  UserRound,
} from "lucide-react";
import { Card } from "@/client/component-ui/Card";
import BoatIllustration from "@/client/component-ui/BoatIllustration";
import { CartoonRoutePinMap } from "@/components/map/cartoon-zone-map";

function LocationMap() {
  return (
    <CartoonRoutePinMap
      targetLatLng={[-6.2345, 106.8031]}
      targetLabel="Titik Terakhir (Ada Sinyal)"
      portLatLng={[-6.105, 106.805]}
      portLabel="Dermaga"
      showRoute={true}
      signalRadiusKm={16}
      statusColor="#ff6d00"
      badgeText="Posisi Terakhir Sebelum Offline"
      showZoomControls={true}
      className="h-36 w-full"
      zoom={11}
    />
  );
}

const tripDetails = [
  { Icon: UserRound, label: "Nakhoda", value: "Pak Budi" },
  { Icon: MapPin, label: "Zona Tujuan", value: "Zona B" },
  { Icon: Fish, label: "Target Ikan", value: "Tongkol & Cakalang" },
  { Icon: CalendarDays, label: "Berangkat", value: "04:30 WIB, 8 Des 2026" },
  { Icon: Clock3, label: "Estimasi Pulang", value: "12:30 WIB" },
];

export default function ActiveTripCard() {
  return (
    <Card className="min-w-0">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white shadow-sm sm:text-sm">
        <Radio size={17} />
        Trip Sedang Berlangsung
      </div>

      <div className="grid min-w-0 gap-3 xl:grid-cols-[minmax(0,1.5fr)_minmax(230px,1fr)]">
        <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(135px,0.8fr)_minmax(0,1.2fr)]">
          <BoatIllustration
            className="h-43 w-full sm:h-full sm:min-h-43"
            alt="Ilustrasi kapal nelayan KM Bahari 02 di laut"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold leading-tight text-ink">
              KM Bahari 02
            </h2>
            <dl className="mt-2 space-y-2">
              {tripDetails.map(({ Icon, label, value }) => (
                <div
                  key={label}
                  className="grid grid-cols-[18px_76px_minmax(0,1fr)] items-center gap-1 border-b border-slate-100 pb-1.5 last:border-0"
                >
                  <Icon size={15} className="text-ocean" aria-hidden="true" />
                  <dt className="text-[10px] text-slate-500 sm:text-[11px]">
                    {label}
                  </dt>
                  <dd className="min-w-0 text-[10px] font-semibold leading-tight text-ink sm:text-[11px]">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <section className="min-w-0 border-t border-line pt-3 xl:border-l xl:border-t-0 xl:pl-3 xl:pt-0">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-ink">
            <MapPin size={19} className="text-ocean" />
            Last Known GPS
          </h2>
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Sinyal Terakhir: 10 mnt lalu
          </div>
          <p className="mt-2 flex items-center gap-2 text-xs font-bold text-ink">
            <MapPin size={16} className="shrink-0 text-ocean" />
            -6.2345, 106.8031
          </p>
          <a
            href="https://maps.google.com/?q=-6.2345,106.8031"
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-navy-200 bg-navy-50 px-2.5 py-1.5 text-[11px] font-bold text-navy-800 transition hover:bg-navy-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
          >
            <MapPin size={14} className="text-emerald-600" />
            Lihat di Google Maps
            <ExternalLink size={12} />
          </a>
          <div className="mt-2">
            <LocationMap />
          </div>
        </section>
      </div>
    </Card>
  );
}
