"use client";

import { useEffect, useRef } from "react";
import type L from "leaflet";
import { AlertTriangle, Crosshair, Globe2, Minus, Plus } from "lucide-react";
import {
  DEMO_PORT,
  demoZones,
  formatWave,
  getWaveStatus,
  type DemoZone,
  type WaveStatus,
} from "@/client/lib/demo-data";
import type { Zone } from "@/client/lib/data";

export interface ZoneEvaluationItem {
  zone: DemoZone;
  result: {
    reachable: boolean;
    maxRadiusKm: number;
    waveM: number;
    windKnot: number;
    waveStatus: WaveStatus;
    blockedByDanger: boolean;
  };
}

/** Konversi daftar zona ringkas dashboard/planner ke struktur peta Leaflet kartun. */
export function adaptWorkspaceZonesToMap(
  zones: Zone[],
  maxRadiusKm: number,
): ZoneEvaluationItem[] {
  return zones.map((z) => {
    const base = demoZones.find((d) => d.id === z.id) ?? demoZones[0];
    const waveStatus = getWaveStatus(z.wave);
    const blockedByDanger = Boolean(z.avoided) || waveStatus === "bahaya";
    const reachable = maxRadiusKm >= base.distanceKm;

    return {
      zone: {
        ...base,
        fish: z.fish.split("&").map((part) => part.trim()),
      },
      result: {
        reachable,
        maxRadiusKm,
        waveM: z.wave,
        windKnot: z.wind,
        waveStatus,
        blockedByDanger,
      },
    };
  });
}

export interface MapPortLocation {
  name: string;
  latLng: [number, number];
}

interface CartoonZoneMapProps {
  evaluations: ZoneEvaluationItem[];
  activeZoneId: DemoZone["id"];
  maxRadiusKm: number;
  stormMode: boolean;
  onSelectZone: (zoneId: DemoZone["id"]) => void;
  port?: MapPortLocation;
  seaBearingDeg?: number | null;
  className?: string;
  compact?: boolean;
  titleBadge?: string;
}

const EARTH_RADIUS_KM = 6371;
const SEA_SECTOR_HALF_ANGLE_DEG = 65;
const SEA_ARC_SEGMENTS = 40;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function destinationLatLng(
  origin: [number, number],
  distanceKm: number,
  bearingDeg: number,
): [number, number] {
  const d = distanceKm / EARTH_RADIUS_KM;
  const brng = toRad(((bearingDeg % 360) + 360) % 360);
  const lat1 = toRad(origin[0]);
  const lng1 = toRad(origin[1]);

  const sinLat2 =
    Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(brng);
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)));
  const y = Math.sin(brng) * Math.sin(d) * Math.cos(lat1);
  const x = Math.cos(d) - Math.sin(lat1) * Math.sin(lat2);
  const lng2 = lng1 + Math.atan2(y, x);

  return [toDeg(lat2), toDeg(lng2)];
}

/** Hitung bearing (derajat) rata-rata dari dermaga ke seluruh zona agar busur selalu menghadap laut. */
function inferSeaBearingFromZones(
  origin: [number, number],
  evaluations: ZoneEvaluationItem[],
): number {
  if (evaluations.length === 0) return 225;
  let sumSin = 0;
  let sumCos = 0;
  const lat1 = toRad(origin[0]);

  for (const item of evaluations) {
    const lat2 = toRad(item.zone.latLng[0]);
    const dLng = toRad(item.zone.latLng[1] - origin[1]);
    const y = Math.sin(dLng) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
    const brng = Math.atan2(y, x);
    sumSin += Math.sin(brng);
    sumCos += Math.cos(brng);
  }

  return (toDeg(Math.atan2(sumSin, sumCos)) + 360) % 360;
}

function buildSeaArcPoints(
  origin: [number, number],
  radiusKm: number,
  centerBearingDeg: number,
  halfAngleDeg = SEA_SECTOR_HALF_ANGLE_DEG,
  segments = SEA_ARC_SEGMENTS,
): [number, number][] {
  const points: [number, number][] = [];
  const startDeg = centerBearingDeg - halfAngleDeg;
  const stepDeg = (halfAngleDeg * 2) / segments;

  for (let i = 0; i <= segments; i += 1) {
    points.push(destinationLatLng(origin, radiusKm, startDeg + i * stepDeg));
  }
  return points;
}

const ZONE_COLORS: Record<
  WaveStatus,
  { stroke: string; fill: string; pinBg: string; pinText: string }
> = {
  aman: {
    stroke: "#16a34a",
    fill: "#22c55e",
    pinBg: "#16a34a",
    pinText: "#ffffff",
  },
  waspada: {
    stroke: "#d97706",
    fill: "#f59e0b",
    pinBg: "#f59e0b",
    pinText: "#0f172a",
  },
  bahaya: {
    stroke: "#dc2626",
    fill: "#ef4444",
    pinBg: "#dc2626",
    pinText: "#ffffff",
  },
};

function getBayBoundsCoordinates(
  evaluations: ZoneEvaluationItem[],
  portLatLng: [number, number],
): [number, number][] {
  return [portLatLng, ...evaluations.map((e) => e.zone.latLng)];
}

const ESRI_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const OSM_FALLBACK_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

/** Pasang layer tile Esri (tanpa API key) dengan fallback otomatis ke OpenStreetMap. */
function attachCartoonTiles(Lmod: typeof L, map: L.Map) {
  let tileErrors = 0;
  let activeLayer: L.TileLayer | null = null;

  const attach = (url: string, attribution: string) => {
    if (activeLayer) {
      activeLayer.remove();
    }
    const layer = Lmod.tileLayer(url, {
      maxZoom: 18,
      attribution,
    }).addTo(map);
    activeLayer = layer;

    if (url === ESRI_TILE_URL) {
      layer.on("tileerror", () => {
        tileErrors += 1;
        if (tileErrors >= 3 && activeLayer === layer) {
          attach(OSM_FALLBACK_URL, "&copy; OpenStreetMap contributors");
        }
      });
    }
  };

  attach(ESRI_TILE_URL, "&copy; Esri &copy; OpenStreetMap");
}

function fitBayBounds(
  map: L.Map,
  evaluations: ZoneEvaluationItem[],
  portLatLng: [number, number],
  compact = false,
  animate = false,
) {
  const narrow = map.getSize().x < 440;
  map.fitBounds(getBayBoundsCoordinates(evaluations, portLatLng), {
    paddingTopLeft: compact
      ? [28, 34]
      : narrow
        ? [66, 74]
        : [86, 72],
    paddingBottomRight: compact
      ? [28, 30]
      : narrow
        ? [52, 56]
        : [66, 58],
    maxZoom: compact ? 11 : 12,
    animate,
  });
}

/** Marker stiker bergaya kartun untuk zona tangkap. */
function buildZoneStickerHtml(
  item: ZoneEvaluationItem,
  isSelected: boolean,
  compact = false,
): string {
  const { zone, result } = item;
  const color = ZONE_COLORS[result.waveStatus];
  const disabled = result.blockedByDanger || !result.reachable;

  if (compact && !isSelected) {
    return `
      <div style="
        display:inline-flex;
        align-items:center;
        gap:4px;
        background:${disabled ? "rgba(255,255,255,0.9)" : "#ffffff"};
        border:2px solid ${disabled ? "#94a3b8" : "#0f172a"};
        border-radius:999px;
        padding:3px 7px 3px 4px;
        box-shadow:0 2px 0 rgba(15,23,42,0.2);
        transform:translate(-50%, -50%);
        cursor:${disabled ? "not-allowed" : "pointer"};
        white-space:nowrap;
        font-family:var(--font-jakarta),system-ui,sans-serif;
      ">
        <span style="
          display:grid;
          place-items:center;
          width:18px;
          height:18px;
          border-radius:999px;
          background:${color.pinBg};
          color:${color.pinText};
          border:1.5px solid #0f172a;
          font-size:10px;
          font-weight:800;
        ">${zone.id}</span>
        <span style="font-size:10px;font-weight:800;color:#0f172a;">${formatWave(result.waveM)}</span>
      </div>
    `;
  }

  const fishSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20 12c-3-4.5-7.5-5.5-11.5-2.8L4 6.5v11l4.5-2.7C12.5 17.5 17 16.5 20 12Z" fill="${color.pinBg}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="15.5" cy="11.5" r="1.1" fill="#ffffff"/>
  </svg>`;

  const stormSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M13 3L5 14h6l-1 7 9-12h-6l0-6Z" fill="#ef4444" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>
  </svg>`;

  const subtitle = result.blockedByDanger
    ? `${formatWave(result.waveM)} · Dihindari`
    : !result.reachable
      ? `${zone.distanceKm} km · Solar kurang`
      : `${formatWave(result.waveM)} · ${zone.fish[0]}`;

  const borderStyle = isSelected
    ? "2.5px solid #1f3c8f"
    : disabled
      ? "2px solid #94a3b8"
      : "2px solid #0f172a";

  const shadowStyle = isSelected
    ? "0 5px 0 #1f3c8f, 0 8px 16px rgba(15, 23, 42, 0.22)"
    : "0 3px 0 rgba(15, 23, 42, 0.22)";

  return `
    <div style="
      display:inline-flex;
      align-items:center;
      gap:${compact ? "5px" : "7px"};
      background:${disabled ? "rgba(255,255,255,0.92)" : "#ffffff"};
      border:${borderStyle};
      border-radius:${compact ? "12px" : "14px"};
      padding:${compact ? "4px 7px 4px 5px" : "5px 9px 5px 6px"};
      box-shadow:${shadowStyle};
      opacity:${disabled ? "0.84" : "1"};
      transform:translate(-50%, -50%) scale(${isSelected && !compact ? "1.06" : "1"});
      transition:transform .18s ease, box-shadow .18s ease;
      cursor:${disabled ? "not-allowed" : "pointer"};
      white-space:nowrap;
      font-family:var(--font-jakarta),system-ui,sans-serif;
    ">
      <span style="
        display:grid;
        place-items:center;
        width:${compact ? "20px" : "24px"};
        height:${compact ? "20px" : "24px"};
        border-radius:999px;
        background:${color.pinBg};
        color:${color.pinText};
        border:2px solid #0f172a;
        font-size:${compact ? "10px" : "11px"};
        font-weight:800;
        flex-shrink:0;
      ">${zone.id}</span>
      <span style="line-height:1.15;">
        <span style="display:flex;align-items:center;gap:4px;font-size:${compact ? "10.5px" : "11.5px"};font-weight:800;color:#0f172a;">
          <span>${zone.code}</span>
          ${result.blockedByDanger ? stormSvg : fishSvg}
        </span>
        <span style="display:block;font-size:${compact ? "9px" : "10px"};font-weight:600;color:#475569;margin-top:1px;">
          ${subtitle}
        </span>
      </span>
    </div>
  `;
}

function buildPortStickerHtml(label = "Dermaga"): string {
  return `
    <div style="
      display:inline-flex;
      align-items:center;
      gap:5px;
      background:#1f3c8f;
      color:#ffffff;
      border:2px solid #0f172a;
      border-radius:12px;
      padding:4px 9px;
      box-shadow:0 3px 0 #0f172a;
      transform:translate(-50%, -50%);
      white-space:nowrap;
      font-family:var(--font-jakarta),system-ui,sans-serif;
    ">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 3v16M7 8h10M5 13c0 3.8 3.1 6.5 7 6.5s7-2.7 7-6.5" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
      <span style="font-size:10.5px;font-weight:800;">${label}</span>
    </div>
  `;
}

/** Gambar ulang lingkaran jangkauan, jalur kapal, area zona, dan sticker marker di peta Leaflet. */
function drawMapOverlays(
  Lmod: typeof L,
  group: L.LayerGroup,
  evaluations: ZoneEvaluationItem[],
  activeZoneId: DemoZone["id"],
  maxRadiusKm: number,
  port: MapPortLocation,
  seaBearingDeg: number | null | undefined,
  onSelect: (zoneId: DemoZone["id"]) => void,
  compact = false,
) {
  group.clearLayers();

  const resolvedBearing =
    typeof seaBearingDeg === "number" && Number.isFinite(seaBearingDeg)
      ? seaBearingDeg
      : inferSeaBearingFromZones(port.latLng, evaluations);

  if (evaluations.length > 0) {
    // 1) Sektor jangkauan BBM & busur radar hanya mengarah ke laut (tidak masuk daratan)
    for (const factor of [0.45, 0.72]) {
      const arcPts = buildSeaArcPoints(
        port.latLng,
        maxRadiusKm * factor,
        resolvedBearing,
      );
      Lmod.polyline(arcPts, {
        color: "#0e7490",
        weight: 1,
        dashArray: "3 5",
        opacity: 0.4,
        interactive: false,
      }).addTo(group);
    }

    const outerArcPts = buildSeaArcPoints(
      port.latLng,
      maxRadiusKm,
      resolvedBearing,
    );
    Lmod.polygon([port.latLng, ...outerArcPts], {
      color: "#1f3c8f",
      weight: 2,
      dashArray: "7 6",
      fillColor: "#06b6d4",
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(group);

    // 2) Rute pelayaran animasi ke zona terpilih
    const activeItem = evaluations.find((e) => e.zone.id === activeZoneId);
    if (activeItem) {
      Lmod.polyline([port.latLng, activeItem.zone.latLng], {
        color: "#ff6d00",
        weight: 3.5,
        dashArray: "8 8",
        opacity: 0.92,
        className: "jn-route-dash",
        interactive: false,
      }).addTo(group);
    }

    // 3) Lingkaran + stiker kartun tiap zona
    for (const item of evaluations) {
      const { zone, result } = item;
      const isSelected = zone.id === activeZoneId;
      const colors = ZONE_COLORS[result.waveStatus];
      const disabled = result.blockedByDanger || !result.reachable;

      const circle = Lmod.circle(zone.latLng, {
        radius: isSelected ? 4100 : 3300,
        color: colors.stroke,
        weight: isSelected ? 3 : 2,
        fillColor: colors.fill,
        fillOpacity: disabled ? 0.16 : isSelected ? 0.34 : 0.22,
      }).addTo(group);

      const marker = Lmod.marker(zone.latLng, {
        icon: Lmod.divIcon({
          className: "",
          html: buildZoneStickerHtml(item, isSelected, compact),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        zIndexOffset: isSelected ? 500 : 100,
      }).addTo(group);

      if (!disabled) {
        const handleSelect = () => onSelect(zone.id);
        circle.on("click", handleSelect);
        marker.on("click", handleSelect);
      }
    }
  }

  // 4) Stiker dermaga aktif (label ringkas agar tidak menumpuk Zona A; nama lengkap ada di badge kiri atas)
  Lmod.marker(port.latLng, {
    icon: Lmod.divIcon({
      className: "",
      html: buildPortStickerHtml("Dermaga"),
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    }),
    zIndexOffset: 400,
    interactive: false,
  }).addTo(group);
}

export function CartoonZoneMap({
  evaluations,
  activeZoneId,
  maxRadiusKm,
  stormMode,
  onSelectZone,
  port,
  seaBearingDeg,
  className = "min-h-[340px]",
  compact = false,
  titleBadge,
}: CartoonZoneMapProps) {
  const activePort: MapPortLocation = port ?? DEMO_PORT;
  const portLat = activePort.latLng[0];
  const portLng = activePort.latLng[1];
  const resolvedTitleBadge =
    titleBadge ?? `Peta Global · ${activePort.name}`;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const lastPortRef = useRef<string>(`${portLat},${portLng}`);
  const lastHasZonesRef = useRef<boolean>(evaluations.length > 0);
  const hasZones = evaluations.length > 0;

  const latestRef = useRef({
    evaluations,
    activeZoneId,
    maxRadiusKm,
    port: activePort,
    seaBearingDeg,
    compact,
    onSelectZone,
  });

  useEffect(() => {
    latestRef.current = {
      evaluations,
      activeZoneId,
      maxRadiusKm,
      port: activePort,
      seaBearingDeg,
      compact,
      onSelectZone,
    };
  }, [
    evaluations,
    activeZoneId,
    maxRadiusKm,
    activePort,
    seaBearingDeg,
    compact,
    onSelectZone,
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let resizeObs: ResizeObserver | null = null;

    async function initMap() {
      const Lmod = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = Lmod;

      const map = Lmod.map(containerRef.current, {
        center: latestRef.current.port.latLng,
        zoom: 11,
        minZoom: 2,
        maxZoom: 15,
        zoomControl: false,
        scrollWheelZoom: false,
        worldCopyJump: true,
      });

      attachCartoonTiles(Lmod, map);
      fitBayBounds(
        map,
        latestRef.current.evaluations,
        latestRef.current.port.latLng,
        latestRef.current.compact,
      );

      const overlayGroup = Lmod.layerGroup().addTo(map);
      mapRef.current = map;
      overlayGroupRef.current = overlayGroup;

      drawMapOverlays(
        Lmod,
        overlayGroup,
        latestRef.current.evaluations,
        latestRef.current.activeZoneId,
        latestRef.current.maxRadiusKm,
        latestRef.current.port,
        latestRef.current.seaBearingDeg,
        (id) => latestRef.current.onSelectZone(id),
        latestRef.current.compact,
      );

      if ("ResizeObserver" in window && containerRef.current) {
        resizeObs = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
          fitBayBounds(
            map,
            latestRef.current.evaluations,
            latestRef.current.port.latLng,
            latestRef.current.compact,
          );
        });
        resizeObs.observe(containerRef.current);
      }
    }

    initMap();

    return () => {
      cancelled = true;
      resizeObs?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      overlayGroupRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!leafletRef.current || !overlayGroupRef.current) return;
    drawMapOverlays(
      leafletRef.current,
      overlayGroupRef.current,
      evaluations,
      activeZoneId,
      maxRadiusKm,
      activePort,
      seaBearingDeg,
      (id) => latestRef.current.onSelectZone(id),
      compact,
    );

    const portKey = `${portLat},${portLng}`;
    const portChanged = lastPortRef.current !== portKey;
    const zonesToggled = lastHasZonesRef.current !== hasZones;
    if (mapRef.current && (portChanged || zonesToggled)) {
      lastPortRef.current = portKey;
      lastHasZonesRef.current = hasZones;
      fitBayBounds(mapRef.current, evaluations, [portLat, portLng], compact, true);
    }
  }, [
    evaluations,
    hasZones,
    activeZoneId,
    maxRadiusKm,
    activePort,
    seaBearingDeg,
    portLat,
    portLng,
    compact,
  ]);

  const handleResetView = () => {
    if (mapRef.current) {
      fitBayBounds(mapRef.current, evaluations, activePort.latLng, compact, true);
    }
  };

  return (
    <div
      className={`jn-cartoon-map relative isolate z-0 overflow-hidden rounded-2xl border-2 border-navy-200/80 bg-[#a7d8ff] shadow-inner ${className}`}
    >
      <div ref={containerRef} className="absolute inset-0 size-full" />

      {/* Overlay Atas: Badge Peta Global + Legenda Ombak */}
      <div
        className={`pointer-events-none relative z-[450] flex flex-wrap items-center justify-between gap-2 ${
          compact ? "p-2" : "p-3"
        }`}
      >
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white/95 font-bold text-slate-800 shadow-xs ${
            compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
          }`}
        >
          <Globe2 className={compact ? "size-3 text-navy-700" : "size-3.5 text-navy-700"} aria-hidden />
          {resolvedTitleBadge}
        </span>

        {!compact && hasZones && (
          <div className="flex flex-wrap items-center gap-2 rounded-full border border-slate-900/15 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-xs">
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-full bg-safe-500" /> Aman (&lt;1,2m)
            </span>
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-full bg-warn-500" /> Hati-hati
            </span>
            <span className="flex items-center gap-1">
              <i className="size-2 rounded-full bg-danger-500" /> Bahaya
            </span>
          </div>
        )}
      </div>

      {/* Overlay Bawah: Peringatan Badai + Kontrol Zoom & Reset Fokus */}
      <div
        className={`pointer-events-none absolute z-[450] flex items-end justify-between gap-2 ${
          compact ? "inset-x-2 bottom-6" : "inset-x-3 bottom-7"
        }`}
      >
        <div>
          {hasZones &&
            (stormMode ? (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-slate-900 bg-danger-500 font-bold text-white shadow-[0_2px_0_#0f172a] ${
                  compact ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-[11px]"
                }`}
              >
                <AlertTriangle className="size-3" aria-hidden />
                Zona C (&gt;1,8 m) dihindari
              </span>
            ) : (
              !compact && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-xs">
                  <span className="h-0.5 w-3 border-t-2 border-dashed border-navy-700" aria-hidden />
                  Jarak solar
                  <span className="text-slate-300" aria-hidden>
                    ·
                  </span>
                  <span className="h-0.5 w-3 border-t-2 border-dashed border-[#ff6d00]" aria-hidden />
                  Rute kapal
                </span>
              )
            ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetView}
            title={`Pusatkan kembali ke ${activePort.name}`}
            className={`inline-flex items-center gap-1 rounded-xl border border-slate-900/20 bg-white/95 font-bold text-navy-800 shadow-sm transition hover:bg-navy-50 active:scale-95 ${
              compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-[11px]"
            }`}
          >
            <Crosshair className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Fokus Dermaga</span>
          </button>

          <div className="inline-flex overflow-hidden rounded-xl border border-slate-900/20 bg-white/95 shadow-sm">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Perkecil peta"
              className={`grid place-items-center text-slate-700 transition hover:bg-slate-100 ${
                compact ? "size-7" : "size-8"
              }`}
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-px bg-slate-200" aria-hidden />
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Perbesar peta"
              className={`grid place-items-center text-slate-700 transition hover:bg-slate-100 ${
                compact ? "size-7" : "size-8"
              }`}
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CartoonRoutePinMapProps {
  targetLatLng: [number, number];
  targetLabel: string;
  portLatLng?: [number, number];
  portLabel?: string;
  showRoute?: boolean;
  statusColor?: string;
  badgeText?: string;
  className?: string;
  zoom?: number;
  signalRadiusKm?: number;
  lostSignalPoint?: [number, number] | null;
  lostSignalLabel?: string;
  showZoomControls?: boolean;
}

function drawRoutePinOverlays(
  Lmod: typeof L,
  map: L.Map,
  group: L.LayerGroup,
  opts: {
    targetLatLng: [number, number];
    targetLabel: string;
    portLatLng: [number, number];
    portLabel: string;
    showRoute: boolean;
    statusColor: string;
    zoom: number;
    signalRadiusKm?: number;
    lostSignalPoint?: [number, number] | null;
    lostSignalLabel?: string;
  },
) {
  const {
    targetLatLng,
    targetLabel,
    portLatLng,
    portLabel,
    showRoute,
    statusColor,
    zoom,
    signalRadiusKm,
    lostSignalPoint,
    lostSignalLabel,
  } = opts;

  group.clearLayers();
  const boundsPts: [number, number][] = [targetLatLng];

  // Lingkaran jangkauan sinyal internet / seluler dari pesisir (opsional)
  if (signalRadiusKm && signalRadiusKm > 0) {
    Lmod.circle(portLatLng, {
      radius: signalRadiusKm * 1000,
      color: "#0284c7",
      weight: 2,
      dashArray: "6 6",
      fillColor: "#38bdf8",
      fillOpacity: 0.14,
      interactive: false,
    }).addTo(group);
  }

  if (showRoute) {
    boundsPts.push(portLatLng);
    Lmod.polyline([portLatLng, targetLatLng], {
      color: "#ff6d00",
      weight: 3.5,
      dashArray: "8 8",
      className: "jn-route-dash",
    }).addTo(group);

    Lmod.marker(portLatLng, {
      icon: Lmod.divIcon({
        className: "",
        html: buildPortStickerHtml(portLabel),
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      interactive: false,
    }).addTo(group);
  } else {
    Lmod.circle(targetLatLng, {
      radius: 1400,
      color: "#1f3c8f",
      weight: 2,
      fillColor: "#3b82f6",
      fillOpacity: 0.18,
    }).addTo(group);
  }

  // Proyeksi perkiraan gerak kapal di luar zona sinyal internet (mode sinyal hilang / telat)
  if (lostSignalPoint) {
    boundsPts.push(lostSignalPoint);
    Lmod.polyline([targetLatLng, lostSignalPoint], {
      color: "#dc2626",
      weight: 3,
      dashArray: "4 7",
      opacity: 0.9,
      interactive: false,
    }).addTo(group);

    Lmod.circle(lostSignalPoint, {
      radius: 2100,
      color: "#dc2626",
      weight: 1.8,
      dashArray: "4 4",
      fillColor: "#ef4444",
      fillOpacity: 0.16,
      interactive: false,
    }).addTo(group);

    Lmod.marker(lostSignalPoint, {
      icon: Lmod.divIcon({
        className: "",
        html: `
          <div style="
            display:inline-flex;
            align-items:center;
            gap:5px;
            background:#fef2f2;
            color:#991b1b;
            border:2px solid #dc2626;
            border-radius:12px;
            padding:3px 8px;
            box-shadow:0 3px 0 rgba(153,27,27,0.22);
            transform:translate(-50%,-50%);
            white-space:nowrap;
            font-family:var(--font-jakarta),system-ui,sans-serif;
          ">
            <span style="width:8px;height:8px;border-radius:999px;background:#dc2626;"></span>
            <span style="font-size:10px;font-weight:800;">${lostSignalLabel ?? "Tanpa Sinyal"}</span>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      }),
      zIndexOffset: 250,
    }).addTo(group);
  }

  // Pin titik target utama (Last Known GPS sebelum internet hilang)
  Lmod.marker(targetLatLng, {
    icon: Lmod.divIcon({
      className: "",
      html: `
        <div style="
          display:inline-flex;
          align-items:center;
          gap:5px;
          background:#ffffff;
          color:#0f172a;
          border:2.2px solid #0f172a;
          border-radius:12px;
          padding:4px 9px 4px 6px;
          box-shadow:0 4px 0 rgba(15,23,42,0.25);
          transform:translate(-50%,-50%);
          white-space:nowrap;
          font-family:var(--font-jakarta),system-ui,sans-serif;
        ">
          <span style="width:10px;height:10px;border-radius:999px;background:${statusColor};border:1.5px solid #0f172a;"></span>
          <span style="font-size:10.5px;font-weight:800;">${targetLabel}</span>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    }),
    zIndexOffset: 350,
  }).addTo(group);

  if (boundsPts.length > 1) {
    map.fitBounds(boundsPts, { padding: [46, 46], maxZoom: 12, animate: false });
  } else {
    map.setView(targetLatLng, zoom, { animate: false });
  }
}

/** Peta Leaflet gaya kartun untuk titik GPS kapal, batas sinyal internet, atau rute riwayat. */
export function CartoonRoutePinMap({
  targetLatLng,
  targetLabel,
  portLatLng = DEMO_PORT.latLng,
  portLabel = "Dermaga",
  showRoute = false,
  statusColor = "#16a34a",
  badgeText,
  className = "min-h-24",
  zoom = 12,
  signalRadiusKm,
  lostSignalPoint = null,
  lostSignalLabel,
  showZoomControls = false,
}: CartoonRoutePinMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const latestRef = useRef({
    targetLatLng,
    targetLabel,
    portLatLng,
    portLabel,
    showRoute,
    statusColor,
    zoom,
    signalRadiusKm,
    lostSignalPoint,
    lostSignalLabel,
  });

  useEffect(() => {
    latestRef.current = {
      targetLatLng,
      targetLabel,
      portLatLng,
      portLabel,
      showRoute,
      statusColor,
      zoom,
      signalRadiusKm,
      lostSignalPoint,
      lostSignalLabel,
    };
  }, [
    targetLatLng,
    targetLabel,
    portLatLng,
    portLabel,
    showRoute,
    statusColor,
    zoom,
    signalRadiusKm,
    lostSignalPoint,
    lostSignalLabel,
  ]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;
    let resizeObs: ResizeObserver | null = null;

    async function init() {
      const Lmod = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = Lmod;
      const map = Lmod.map(containerRef.current, {
        center: latestRef.current.targetLatLng,
        zoom: latestRef.current.zoom,
        minZoom: 4,
        maxZoom: 16,
        zoomControl: false,
        scrollWheelZoom: false,
      });

      attachCartoonTiles(Lmod, map);
      const group = Lmod.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      drawRoutePinOverlays(Lmod, map, group, latestRef.current);

      if ("ResizeObserver" in window && containerRef.current) {
        resizeObs = new ResizeObserver(() => {
          map.invalidateSize({ animate: false });
          drawRoutePinOverlays(Lmod, map, group, latestRef.current);
        });
        resizeObs.observe(containerRef.current);
      }
    }

    init();

    return () => {
      cancelled = true;
      resizeObs?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  useEffect(() => {
    const Lmod = leafletRef.current;
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!Lmod || !map || !group) return;
    drawRoutePinOverlays(Lmod, map, group, {
      targetLatLng,
      targetLabel,
      portLatLng,
      portLabel,
      showRoute,
      statusColor,
      zoom,
      signalRadiusKm,
      lostSignalPoint,
      lostSignalLabel,
    });
  }, [
    targetLatLng,
    targetLabel,
    portLatLng,
    portLabel,
    showRoute,
    statusColor,
    zoom,
    signalRadiusKm,
    lostSignalPoint,
    lostSignalLabel,
  ]);

  const handleRecenter = () => {
    const map = mapRef.current;
    const Lmod = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !Lmod || !group) return;
    drawRoutePinOverlays(Lmod, map, group, latestRef.current);
  };

  return (
    <div
      className={`jn-cartoon-map relative isolate z-0 overflow-hidden rounded-xl border border-navy-200/80 bg-[#a7d8ff] shadow-inner ${className}`}
    >
      <div ref={containerRef} className="absolute inset-0 size-full" />
      {badgeText && (
        <span className="pointer-events-none relative z-[450] m-2 inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white/95 px-2.5 py-0.5 text-[10px] font-bold text-ink shadow-xs">
          <Globe2 className="size-3 text-navy-700" aria-hidden />
          {badgeText}
        </span>
      )}

      {showZoomControls && (
        <div className="pointer-events-auto absolute bottom-6 right-2 z-[450] flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRecenter}
            title="Pusatkan kembali ke titik sinyal terakhir"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-900/20 bg-white/95 px-2 py-1 text-[10.5px] font-bold text-navy-800 shadow-sm transition hover:bg-navy-50"
          >
            <Crosshair className="size-3" aria-hidden />
            <span className="hidden sm:inline">Fokus Titik</span>
          </button>
          <div className="inline-flex overflow-hidden rounded-xl border border-slate-900/20 bg-white/95 shadow-sm">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Perkecil peta lokasi"
              className="grid size-7 place-items-center text-slate-700 transition hover:bg-slate-100"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-px bg-slate-200" aria-hidden />
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Perbesar peta lokasi"
              className="grid size-7 place-items-center text-slate-700 transition hover:bg-slate-100"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
