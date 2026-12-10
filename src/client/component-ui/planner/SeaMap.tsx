import { Anchor, ChevronDown, Map, Minus, Plus } from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";
import { Zone, ZoneId } from "@/lib/data";

/**
 * Peta sementara berbasis SVG supaya tampilan sama dengan desain.
 * Untuk produksi, ganti isi <svg> dengan MapLibre GL / Leaflet + tile satelit
 * dan gambar poligon zona sebagai GeoJSON layer.
 */
export default function SeaMap({
  zones,
  selected,
  onSelect,
}: {
  zones: Zone[];
  selected: ZoneId;
  onSelect: (id: ZoneId) => void;
}) {
  const sel = zones.find((z) => z.id === selected)!;
  const pin = (id: ZoneId, x: number, y: number, color: string) => (
    <g key={id} onClick={() => onSelect(id)} className="cursor-pointer" role="button" aria-label={`Zona ${id}`}>
      <circle cx={x} cy={y} r={id === selected ? 26 : 22} fill={color} stroke="#fff" strokeWidth={3} />
      <text x={x} y={y + 8} textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff">{id}</text>
    </g>
  );

  return (
    <Card className="flex min-h-110 flex-col p-2!">
      <div className="flex items-center gap-2 px-1.5 pb-2 pt-1">
        <Map size={21} className="shrink-0 text-ocean-dark" />
        <h2 className="text-base font-extrabold">Peta Cuaca Laut</h2>
        <button className="ml-auto flex items-center gap-2 rounded-full border border-line px-2.5 py-1.5 text-[11px] font-semibold sm:text-xs">
          Lapisan: Cuaca + Ombak <ChevronDown size={16} />
        </button>
      </div>

      <div className="relative min-h-97.5 flex-1 overflow-hidden rounded-lg xl:min-h-0">
        <svg viewBox="0 0 900 780" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img"
          aria-label="Peta cuaca laut dengan zona A, B, dan C">
          <defs>
            <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1d6fa5" /><stop offset="1" stopColor="#0b3a78" />
            </linearGradient>
          </defs>
          <rect width="900" height="780" fill="url(#sea)" />
          {/* zona aman */}
          <path d="M250 0 H900 V260 L640 370 L430 330 L300 560 L240 420 L180 280 Z" fill="#22a85a" opacity=".78" />
          <path d="M180 280 L300 560 Q420 640 520 560 L640 370 L430 330 Z" fill="#17a055" opacity=".9" />
          {/* zona bahaya */}
          <path d="M900 240 V620 L650 690 Q560 620 590 520 L640 380 Z" fill="#d6454f" opacity=".72" />
          {/* daratan */}
          <path d="M0 0 H250 L180 280 L240 420 L300 560 L250 650 L120 780 H0 Z" fill="#3f6b3a" />
          <path d="M0 0 H120 L90 300 L130 520 L60 780 H0 Z" fill="#2c4f2e" opacity=".7" />
          {/* radius */}
          <circle cx="410" cy="440" r="190" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="8 8" opacity=".85" />
          {pin("A", 760, 150, "#15803d")}
          {pin("B", 430, 440, "#166534")}
          {pin("C", 700, 520, "#c1272d")}
          {/* pelabuhan */}
          <g>
            <circle cx="270" cy="480" r="22" fill="#2563eb" stroke="#fff" strokeWidth="3" />
            <foreignObject x="258" y="468" width="24" height="24">
              <Anchor size={24} color="#fff" />
            </foreignObject>
            <text x="305" y="470" fontSize="21" fontWeight="800" fill="#fff" stroke="#0f2438" strokeWidth="3" paintOrder="stroke">Dermaga</text>
            <text x="305" y="496" fontSize="21" fontWeight="800" fill="#fff" stroke="#0f2438" strokeWidth="3" paintOrder="stroke">IPB</text>
          </g>
        </svg>

        {/* tooltip zona terpilih */}
        <div className="absolute left-[34%] top-[16%] rounded-lg bg-white px-3 py-2 text-xs shadow-lg">
          <b>Zona {sel.id}</b>
          <div>Ombak {sel.wave.toString().replace(".", ",")} m • Angin {sel.wind} knot</div>
        </div>

        {/* kontrol zoom */}
        <div className="absolute left-3 top-3 flex flex-col overflow-hidden rounded-lg bg-white shadow">
          <button aria-label="Perbesar" className="p-2 hover:bg-page"><Plus size={20} /></button>
          <button aria-label="Perkecil" className="border-t border-line p-2 hover:bg-page"><Minus size={20} /></button>
        </div>

        <div className="absolute bottom-3 left-3 rounded bg-white/85 px-6 py-0.5 text-xs font-bold">10 km</div>

        <ul className="absolute bottom-2 right-2 flex gap-2 rounded-lg bg-white px-2.5 py-2 text-[10px] font-semibold shadow sm:gap-3 sm:text-xs">
          <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-safe" />Aman</li>
          <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-warn" />Waspada</li>
          <li className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-danger" />Bahaya</li>
        </ul>
      </div>
    </Card>
  );
}
