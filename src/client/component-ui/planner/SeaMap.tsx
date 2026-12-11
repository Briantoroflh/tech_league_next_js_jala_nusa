"use client";

import { useMemo } from "react";
import { Map, Globe2 } from "lucide-react";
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
    <Card className="flex min-h-105 flex-col p-3!">
      <div className="mb-2.5 flex flex-wrap items-center gap-2 px-0.5">
        <Map size={20} className="shrink-0 text-navy-700" />
        <h2 className="text-base font-extrabold text-ink">Peta Cuaca &amp; Zona Tangkap</h2>
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-navy-200 bg-navy-50 px-2.5 py-1 text-[11px] font-bold text-navy-700">
          <Globe2 size={13} />
          Peta Kartun Global · Radius {maxRadiusKm} km
        </span>
      </div>

      <CartoonZoneMap
        evaluations={evaluations}
        activeZoneId={selected}
        maxRadiusKm={maxRadiusKm}
        stormMode={hasStorm}
        onSelectZone={onSelect}
        className="min-h-96 flex-1 rounded-xl"
      />
    </Card>
  );
}
