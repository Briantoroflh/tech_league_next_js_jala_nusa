"use client";

import { useEffect, useRef } from "react";
import type L from "leaflet";
import { AlertTriangle, Crosshair, Globe2, Minus, Plus } from "lucide-react";
import {
  DEMO_PORT,
  formatWave,
  type DemoZone,
  type WaveStatus,
} from "@/lib/demo-data";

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

interface CartoonZoneMapProps {
  evaluations: ZoneEvaluationItem[];
  activeZoneId: DemoZone["id"];
  maxRadiusKm: number;
  stormMode: boolean;
  onSelectZone: (zoneId: DemoZone["id"]) => void;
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

function getBayBoundsCoordinates(evaluations: ZoneEvaluationItem[]): [number, number][] {
  return [DEMO_PORT.latLng, ...evaluations.map((e) => e.zone.latLng)];
}

const ESRI_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}";
const OSM_FALLBACK_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function fitBayBounds(map: L.Map, evaluations: ZoneEvaluationItem[], animate = false) {
  const narrow = map.getSize().x < 440;
  map.fitBounds(getBayBoundsCoordinates(evaluations), {
    paddingTopLeft: narrow ? [66, 74] : [86, 72],
    paddingBottomRight: narrow ? [52, 56] : [66, 58],
    animate,
  });
}

/** Marker stiker bergaya kartun untuk zona tangkap. */
function buildZoneStickerHtml(item: ZoneEvaluationItem, isSelected: boolean): string {
  const { zone, result } = item;
  const color = ZONE_COLORS[result.waveStatus];
  const disabled = result.blockedByDanger || !result.reachable;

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
      gap:7px;
      background:${disabled ? "rgba(255,255,255,0.9)" : "#ffffff"};
      border:${borderStyle};
      border-radius:14px;
      padding:5px 9px 5px 6px;
      box-shadow:${shadowStyle};
      opacity:${disabled ? "0.8" : "1"};
      transform:translate(-50%, -50%) scale(${isSelected ? "1.06" : "1"});
      transition:transform .18s ease, box-shadow .18s ease;
      cursor:${disabled ? "not-allowed" : "pointer"};
      white-space:nowrap;
      font-family:var(--font-jakarta),system-ui,sans-serif;
    ">
      <span style="
        display:grid;
        place-items:center;
        width:24px;
        height:24px;
        border-radius:999px;
        background:${color.pinBg};
        color:${color.pinText};
        border:2px solid #0f172a;
        font-size:11px;
        font-weight:800;
        flex-shrink:0;
      ">${zone.id}</span>
      <span style="line-height:1.15;">
        <span style="display:flex;align-items:center;gap:4px;font-size:11.5px;font-weight:800;color:#0f172a;">
          <span>${zone.code}</span>
          ${result.blockedByDanger ? stormSvg : fishSvg}
        </span>
        <span style="display:block;font-size:10px;font-weight:600;color:#475569;margin-top:1px;">
          ${subtitle}
        </span>
      </span>
    </div>
  `;
}

function buildPortStickerHtml(): string {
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
      <span style="font-size:10.5px;font-weight:800;">Dermaga</span>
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
  onSelect: (zoneId: DemoZone["id"]) => void,
) {
  group.clearLayers();

  // 1) Radius jangkauan BBM dari Dermaga Pelabuhanratu
  Lmod.circle(DEMO_PORT.latLng, {
    radius: maxRadiusKm * 1000,
    color: "#1f3c8f",
    weight: 2,
    dashArray: "7 6",
    fillColor: "#ffffff",
    fillOpacity: 0.16,
    interactive: false,
  }).addTo(group);

  // 2) Rute pelayaran animasi ke zona terpilih
  const activeItem = evaluations.find((e) => e.zone.id === activeZoneId);
  if (activeItem) {
    Lmod.polyline([DEMO_PORT.latLng, activeItem.zone.latLng], {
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
        html: buildZoneStickerHtml(item, isSelected),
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

  // 4) Stiker Dermaga Pelabuhanratu
  Lmod.marker(DEMO_PORT.latLng, {
    icon: Lmod.divIcon({
      className: "",
      html: buildPortStickerHtml(),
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
}: CartoonZoneMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const leafletRef = useRef<typeof L | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);

  const latestRef = useRef({
    evaluations,
    activeZoneId,
    maxRadiusKm,
    onSelectZone,
  });

  useEffect(() => {
    latestRef.current = { evaluations, activeZoneId, maxRadiusKm, onSelectZone };
  }, [evaluations, activeZoneId, maxRadiusKm, onSelectZone]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let cancelled = false;

    async function initMap() {
      const Lmod = (await import("leaflet")).default;
      if (cancelled || !containerRef.current) return;

      leafletRef.current = Lmod;

      const map = Lmod.map(containerRef.current, {
        center: [-7.08, 106.4],
        zoom: 11,
        minZoom: 2,
        maxZoom: 15,
        zoomControl: false,
        scrollWheelZoom: false,
        worldCopyJump: true,
      });

      // Esri World Street Map (gratis tanpa API key) dengan fallback otomatis ke OpenStreetMap jika tile gagal dimuat
      let tileErrors = 0;
      const attachTileLayer = (url: string, attribution: string) => {
        if (tileLayerRef.current) {
          tileLayerRef.current.remove();
        }
        const layer = Lmod.tileLayer(url, {
          maxZoom: 18,
          attribution,
        }).addTo(map);
        tileLayerRef.current = layer;

        if (url === ESRI_TILE_URL) {
          layer.on("tileerror", () => {
            tileErrors += 1;
            if (tileErrors >= 3 && tileLayerRef.current === layer) {
              attachTileLayer(OSM_FALLBACK_URL, "&copy; OpenStreetMap contributors");
            }
          });
        }
      };

      attachTileLayer(ESRI_TILE_URL, "&copy; Esri &copy; OpenStreetMap");

      fitBayBounds(map, latestRef.current.evaluations);

      const overlayGroup = Lmod.layerGroup().addTo(map);
      mapRef.current = map;
      overlayGroupRef.current = overlayGroup;

      drawMapOverlays(
        Lmod,
        overlayGroup,
        latestRef.current.evaluations,
        latestRef.current.activeZoneId,
        latestRef.current.maxRadiusKm,
        (id) => latestRef.current.onSelectZone(id),
      );
    }

    initMap();

    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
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
      (id) => latestRef.current.onSelectZone(id),
    );
  }, [evaluations, activeZoneId, maxRadiusKm]);

  const handleResetView = () => {
    if (mapRef.current) {
      fitBayBounds(mapRef.current, evaluations, true);
    }
  };

  return (
    <div className="jn-cartoon-map relative isolate z-0 min-h-[340px] overflow-hidden rounded-2xl border-2 border-navy-200/80 bg-[#a7d8ff] shadow-inner">
      <div ref={containerRef} className="absolute inset-0 size-full" />

      {/* Overlay Atas: Badge Peta Global + Legenda Ombak */}
      <div className="pointer-events-none relative z-[450] flex flex-wrap items-center justify-between gap-2 p-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-slate-800 shadow-xs">
          <Globe2 className="size-3.5 text-navy-700" aria-hidden />
          Peta Global · Teluk Pelabuhanratu
        </span>

        <div className="flex items-center gap-2 rounded-full border border-slate-900/15 bg-white/95 px-2.5 py-1 text-[10.5px] font-semibold text-slate-700 shadow-xs">
          <span className="flex items-center gap-1">
            <i className="size-2 rounded-full bg-safe-500" /> &lt;1,2m
          </span>
          <span className="flex items-center gap-1">
            <i className="size-2 rounded-full bg-warn-500" /> 1,2–1,8m
          </span>
          <span className="flex items-center gap-1">
            <i className="size-2 rounded-full bg-danger-500" /> &gt;1,8m
          </span>
        </div>
      </div>

      {/* Overlay Bawah: Peringatan Badai + Kontrol Zoom & Reset Fokus */}
      <div className="pointer-events-none absolute inset-x-3 bottom-7 z-[450] flex items-end justify-between gap-2">
        <div>
          {stormMode && (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-slate-900 bg-danger-500 px-3 py-1 text-[11px] font-bold text-white shadow-[0_2px_0_#0f172a]">
              <AlertTriangle className="size-3.5" aria-hidden />
              Zona C (2,3 m) diblokir AI
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetView}
            title="Pusatkan kembali ke Teluk Pelabuhanratu"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-900/20 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-navy-800 shadow-sm transition hover:bg-navy-50 active:scale-95"
          >
            <Crosshair className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Fokus Teluk</span>
          </button>

          <div className="inline-flex overflow-hidden rounded-xl border border-slate-900/20 bg-white/95 shadow-sm">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              aria-label="Perkecil peta"
              className="grid size-8 place-items-center text-slate-700 transition hover:bg-slate-100"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span className="w-px bg-slate-200" aria-hidden />
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              aria-label="Perbesar peta"
              className="grid size-8 place-items-center text-slate-700 transition hover:bg-slate-100"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
