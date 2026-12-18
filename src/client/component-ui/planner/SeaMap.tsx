"use client";

import { useMemo } from "react";
import { Compass, Map } from "lucide-react";
import { Card } from "@/client/component-ui/Card";
import {
  CartoonZoneMap,
  adaptWorkspaceZonesToMap,
} from "@/components/map/cartoon-zone-map";
import { KM_PER_LITER } from "@/lib/demo-data";
import { Zone, ZoneId } from "@/lib/data";

export default function SeaMap({
  zones,
  selected,
  onSelect,
  dieselLiters = 80,
}: {
  zones: Zone[];
  selected: ZoneId;
  onSelect: (id: ZoneId) => void;
  dieselLiters?: number;
}) {
  const maxRadiusKm = Math.max(12, Math.round(dieselLiters * KM_PER_LITER * 0.5));
  const evaluations = useMemo(
    () => adaptWorkspaceZonesToMap(zones, maxRadiusKm),
    [zones, maxRadiusKm],
  );
  const hasStorm = zones.some((z) => z.avoided || z.status === "BAHAYA");

  return (
    <Card className="flex min-h-105 flex-col">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Map size={20} className="shrink-0 text-navy-700" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-slate-900">Peta Zona &amp; Cuaca</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-50 px-3 py-1 text-xs font-bold text-navy-700">
          <Compass size={13} aria-hidden="true" />
          Jangkauan ~{maxRadiusKm} km
        </span>
      </div>

      <CartoonZoneMap
        evaluations={evaluations}
        activeZoneId={selected}
        maxRadiusKm={maxRadiusKm}
        stormMode={hasStorm}
        onSelectZone={onSelect}
        titleBadge="Teluk Pelabuhanratu"
        className="min-h-88 flex-1 rounded-2xl"
      />
    </Card>
  );
}
