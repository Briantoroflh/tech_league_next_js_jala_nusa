"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CloudSun, RefreshCw, Waves } from "lucide-react";
import { Card, CardTitle } from "@/client/components/card";
import {
  CartoonZoneMap,
  adaptWorkspaceZonesToMap,
} from "@/client/components/map/cartoon-zone-map";
import { ZONES, type ZoneId } from "@/client/lib/data";

const weatherLevels = [
  { title: "Aman", range: "< 1,2 m", dot: "bg-safe-500" },
  { title: "Waspada", range: "1,2 – 1,8 m", dot: "bg-warn-500" },
  { title: "Bahaya", range: "> 1,8 m", dot: "bg-danger-500" },
];

export default function WeatherMapCard() {
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>("B");

  const evaluations = useMemo(
    () => adaptWorkspaceZonesToMap(ZONES, 64),
    [],
  );

  return (
    <Card className="flex min-w-0 flex-col">
      <CardTitle
        icon={<CloudSun size={21} />}
        aside={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-50 px-2.5 py-1 text-[10px] font-bold text-safe-700">
            <span className="h-1.5 w-1.5 rounded-full bg-safe-500" />
            Data Real-Time
          </span>
        }
      >
        Peta Cuaca Laut
      </CardTitle>

      <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-muted">
        <span>Klik zona pada peta untuk detail cepat</span>
        <span className="inline-flex items-center gap-1 text-navy-700">
          Update: 07:40 WIB <RefreshCw size={12} />
        </span>
      </div>

      <div className="flex min-h-56 flex-1 flex-col gap-2.5 sm:flex-row">
        <CartoonZoneMap
          evaluations={evaluations}
          activeZoneId={activeZoneId}
          maxRadiusKm={64}
          stormMode={true}
          onSelectZone={setActiveZoneId}
          compact
          className="min-h-56 flex-1 rounded-xl"
        />
        <div className="flex shrink-0 flex-row flex-wrap items-center justify-between gap-2.5 sm:w-28 sm:flex-col sm:items-stretch sm:justify-center">
          {weatherLevels.map(({ title, range, dot }) => (
            <div key={title} className="flex items-start gap-2">
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
              <p className="text-[11px] font-bold leading-tight text-ink">
                {title}
                <span className="mt-0.5 block font-medium text-muted">{range}</span>
              </p>
            </div>
          ))}
          <Link
            href="/perencana"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#ff6d00] px-2.5 py-2 text-[11px] font-bold text-[#0e1636] shadow-xs transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-700"
          >
            Lihat Detail <Waves size={13} />
          </Link>
        </div>
      </div>
    </Card>
  );
}
