"use client";

import { useEffect, useRef } from "react";
import { SAFE_ESTUARY_DEPTH_M, formatMeter } from "@/lib/tide-data";

interface TideHarborCanvasProps {
  hour: number;
  depthM: number;
  waveM: number;
  trend: string;
  estuaryStatus: "aman" | "hati-hati" | "dangkal";
  compact?: boolean;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function lerpColor(c1: string, c2: string, t: number) {
  const a = hexToRgb(c1);
  const b = hexToRgb(c2);
  return `rgb(${Math.round(lerp(a.r, b.r, t))}, ${Math.round(lerp(a.g, b.g, t))}, ${Math.round(lerp(a.b, b.b, t))})`;
}

interface SkyStops {
  h: number;
  top: string;
  low: string;
  waterTop: string;
  waterDeep: string;
  night: number;
}

const HOUR_STOPS: SkyStops[] = [
  { h: 0, top: "#0a1330", low: "#1c3368", waterTop: "#1a3c73", waterDeep: "#091738", night: 1 },
  { h: 4.5, top: "#172756", low: "#7f5b82", waterTop: "#284c82", waterDeep: "#10214a", night: 0.68 },
  { h: 6, top: "#2d6bc8", low: "#ffb978", waterTop: "#2b74b8", waterDeep: "#143875", night: 0.08 },
  { h: 12, top: "#1c64cf", low: "#9ad0fa", waterTop: "#2685ce", waterDeep: "#11468c", night: 0 },
  { h: 16.5, top: "#2958b3", low: "#f7be85", waterTop: "#2969a8", waterDeep: "#13326b", night: 0.14 },
  { h: 18, top: "#24255c", low: "#ff8c52", waterTop: "#3d3f75", waterDeep: "#171c45", night: 0.6 },
  { h: 20, top: "#0f1a42", low: "#21366b", waterTop: "#1a3c73", waterDeep: "#091738", night: 0.95 },
  { h: 24, top: "#0a1330", low: "#1c3368", waterTop: "#1a3c73", waterDeep: "#091738", night: 1 },
];

function getSkyPalette(hourFloat: number) {
  const h = ((hourFloat % 24) + 24) % 24;
  let a = HOUR_STOPS[0];
  let b = HOUR_STOPS[HOUR_STOPS.length - 1];
  for (let i = 0; i < HOUR_STOPS.length - 1; i++) {
    if (h >= HOUR_STOPS[i].h && h <= HOUR_STOPS[i + 1].h) {
      a = HOUR_STOPS[i];
      b = HOUR_STOPS[i + 1];
      break;
    }
  }
  const t = clamp((h - a.h) / (b.h - a.h || 1), 0, 1);
  return {
    top: lerpColor(a.top, b.top, t),
    low: lerpColor(a.low, b.low, t),
    waterTop: lerpColor(a.waterTop, b.waterTop, t),
    waterDeep: lerpColor(a.waterDeep, b.waterDeep, t),
    night: lerp(a.night, b.night, t),
  };
}

export function TideHarborCanvas({
  hour,
  depthM,
  waveM,
  trend,
  estuaryStatus,
  compact = false,
}: TideHarborCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const targetRef = useRef({
    hour,
    depthM,
    waveM,
    trend,
    estuaryStatus,
  });

  useEffect(() => {
    targetRef.current = { hour, depthM, waveM, trend, estuaryStatus };
  }, [hour, depthM, waveM, trend, estuaryStatus]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const sim = {
      smoothHour: targetRef.current.hour,
      smoothDepth: targetRef.current.depthM,
      smoothWave: targetRef.current.waveM,
      elapsed: 0,
      w: 640,
      h: compact ? 168 : 196,
    };

    const stars = Array.from({ length: 24 }, (_, idx) => ({
      x: ((idx * 37) % 95) / 100 + 0.02,
      y: ((idx * 53) % 34) / 100 + 0.04,
      r: 0.8 + (idx % 3) * 0.45,
      phase: idx * 0.9,
    }));

    const renderScene = () => {
      const w = sim.w;
      const h = sim.h;
      const pal = getSkyPalette(sim.smoothHour);
      const isRising = targetRef.current.trend.includes("Naik") || targetRef.current.trend.includes("Puncak");
      const currentFlowDir = isRising ? -1 : 1; // Pasang -> arus masuk ke dermaga (kiri), Surut -> keluar

      // 1) Langit bergradien
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      skyGrad.addColorStop(0, pal.top);
      skyGrad.addColorStop(1, pal.low);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2) Bintang & Bulan saat malam/subuh/senja
      if (pal.night > 0.25) {
        const starAlpha = clamp((pal.night - 0.25) / 0.65, 0, 1);
        for (const s of stars) {
          const twinkle = 0.55 + 0.45 * Math.sin(sim.elapsed * 2 + s.phase);
          ctx.fillStyle = `rgba(241, 245, 249, ${starAlpha * twinkle * 0.85})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Bulan di pojok kanan atas
        const mx = w * 0.84;
        const my = h * 0.2;
        ctx.fillStyle = `rgba(191, 219, 254, ${starAlpha * 0.22})`;
        ctx.beginPath();
        ctx.arc(mx, my, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(248, 250, 252, ${starAlpha})`;
        ctx.beginPath();
        ctx.arc(mx, my, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Matahari sesuai jam siang (06..18)
        const dayRatio = clamp((sim.smoothHour - 5.5) / 13, 0, 1);
        const sunX = lerp(w * 0.28, w * 0.86, dayRatio);
        const sunArcY = h * 0.44 - Math.sin(dayRatio * Math.PI) * (h * 0.29);
        const halo = ctx.createRadialGradient(sunX, sunArcY, 4, sunX, sunArcY, 36);
        halo.addColorStop(0, "rgba(255, 251, 235, 0.85)");
        halo.addColorStop(0.45, "rgba(253, 224, 71, 0.28)");
        halo.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunArcY, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(sunX, sunArcY, 13, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3) Koordinat skala kedalaman air di muara
      // Dasar muara (sandbar dangkal ~ 0.15 m) berada dekat dasar kanvas
      const seabedY = h - 18;
      const maxMeterY = h * 0.34; // ketinggian 1.75m
      const meterToY = (m: number) => {
        const ratio = clamp(m / 1.75, 0, 1.05);
        return lerp(seabedY, maxMeterY, ratio);
      };

      const baseWaterY = meterToY(sim.smoothDepth);
      const safeMarkY = meterToY(SAFE_ESTUARY_DEPTH_M);
      const waveAmpPx = clamp(sim.smoothWave * 3.8, 2.2, 10.5);
      const waveFreq = 0.021;
      const wavePhase = sim.elapsed * (1.6 + sim.smoothWave * 0.55) * currentFlowDir;

      const waterYAt = (x: number, layer = 0) =>
        baseWaterY +
        layer * 4 +
        Math.sin(x * waveFreq + wavePhase + layer * 1.3) * waveAmpPx +
        Math.cos(x * 0.043 - wavePhase * 0.7) * (waveAmpPx * 0.32);

      // 4) Gelombang air laut & area terisi sampai dasar
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        ctx.lineTo(x, waterYAt(x, 1));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = lerpColor(pal.waterTop, "#ffffff", 0.14);
      ctx.globalAlpha = 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;

      const waterGrad = ctx.createLinearGradient(0, baseWaterY - 6, 0, h);
      waterGrad.addColorStop(0, pal.waterTop);
      waterGrad.addColorStop(1, pal.waterDeep);

      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) {
        ctx.lineTo(x, waterYAt(x, 0));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = waterGrad;
      ctx.fill();

      // Garis buih putih puncak ombak
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = waterYAt(x, 0);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Garis panah arus kecil di dalam air sesuai Pasang Naik / Surut Turun
      ctx.strokeStyle = "rgba(186, 230, 253, 0.34)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 4; i++) {
        const rawX = ((i * w) / 4 + sim.elapsed * 26 * currentFlowDir + w * 10) % w;
        const fy = lerp(baseWaterY + 12, seabedY - 12, (i % 2 === 0 ? 0.35 : 0.65));
        if (fy > baseWaterY + 6 && fy < seabedY - 4) {
          ctx.beginPath();
          ctx.moveTo(rawX, fy);
          ctx.lineTo(rawX + 18 * currentFlowDir, fy);
          ctx.stroke();
        }
      }

      // 5) Gundukan Dasar Pasir & Karang Muara (tampak jelas kalau air surut rendah!)
      const sandGrad = ctx.createLinearGradient(0, seabedY - 12, 0, h);
      sandGrad.addColorStop(0, "#d4b483");
      sandGrad.addColorStop(1, "#9c7b4d");
      ctx.fillStyle = sandGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, seabedY - 14);
      ctx.quadraticCurveTo(w * 0.25, seabedY - 8, w * 0.48, seabedY - 4);
      ctx.quadraticCurveTo(w * 0.66, seabedY - 10, w * 0.8, seabedY - 2);
      ctx.lineTo(w, seabedY + 2);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Batu karang kecil di dasar alur muara tepat di area kapal
      const barX = w * 0.54;
      const barTopY = seabedY - 9;
      ctx.fillStyle = "#7c6548";
      ctx.beginPath();
      ctx.ellipse(barX - 18, seabedY - 3, 18, 6, 0, Math.PI, 0);
      ctx.ellipse(barX + 14, seabedY - 2, 22, 7, 0, Math.PI, 0);
      ctx.fill();

      // 6) Dermaga & Tiang Pengukur Ketinggian Air (Sisi Kiri)
      const pierW = Math.min(122, w * 0.22);
      const deckY = maxMeterY - 6;

      // Tiang pancang dermaga
      ctx.fillStyle = "#334155";
      ctx.fillRect(18, deckY, 9, h - deckY);
      ctx.fillRect(pierW - 18, deckY, 9, h - deckY);

      // Lantai dermaga beton/kayu
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, deckY - 7, pierW + 8, 9);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(pierW - 4, deckY - 7, 12, 4);

      // Tiang Skala Air di depan dermaga (0.5m, 1.0m Batas Aman, 1.5m)
      const gaugeX = pierW + 14;
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(gaugeX - 3, maxMeterY - 8, 6, seabedY - maxMeterY + 12);

      // Zona aman >= 1.0m di skala
      ctx.fillStyle = "#10b981";
      ctx.fillRect(gaugeX - 2, maxMeterY - 4, 4, safeMarkY - maxMeterY + 4);
      // Zona dangkal < 1.0m
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(gaugeX - 2, safeMarkY, 4, seabedY - safeMarkY);

      // Garis penanda 1,0 m Batas Aman Muara
      ctx.strokeStyle = "rgba(52, 211, 153, 0.8)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gaugeX + 6, safeMarkY);
      ctx.lineTo(w - 12, safeMarkY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "700 10px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
      ctx.fillText("1,0m Aman", gaugeX + 8, safeMarkY - 4);
      ctx.fillStyle = "rgba(253, 230, 138, 0.9)";
      ctx.fillText("0,5m", gaugeX + 8, meterToY(0.5) - 3);

      // 7) Kapal Nelayan KM Bahari 02 mengapung pada ketinggian permukaan air
      const boatX = clamp(w * 0.56, pierW + 96, w - 82);
      const boatSurfaceY = waterYAt(boatX, 0);
      const slope = Math.atan2(
        waterYAt(boatX + 12, 0) - waterYAt(boatX - 12, 0),
        24,
      );
      const boatScale = clamp(w / 620, 0.78, 1.04);
      const hullDraftPx = 11 * boatScale; // kedalaman lunas di bawah garis air

      // Jarak lunas kapal ke dasar muara
      const keelY = boatSurfaceY + hullDraftPx;
      const clearancePx = Math.max(0, barTopY - keelY);
      const isDangerShallow = sim.smoothDepth < 0.84;

      ctx.save();
      ctx.translate(boatX, boatSurfaceY - 2 * boatScale);
      ctx.rotate(slope * 0.85);
      ctx.scale(boatScale, boatScale);

      // Tiang layar & bendera Merah-Putih
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(-4, -52);
      ctx.stroke();

      const flagWave = Math.sin(sim.elapsed * 5) * 1.4;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-4, -52, 14, 4.5 + flagWave * 0.15);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -47.5, 14, 4.5 + flagWave * 0.15);

      // Kabin kemudi kapal
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-24, -30, 32, 16, 4);
      ctx.fill();
      ctx.stroke();

      // Jendela kabin (menyala kuning hangat saat malam)
      ctx.fillStyle = pal.night > 0.45 ? "#fde047" : "#38bdf8";
      ctx.fillRect(-19, -25, 9, 6);
      ctx.fillRect(-7, -25, 9, 6);

      // Atap oranye khas JalaNusa
      ctx.fillStyle = "#ff6d00";
      ctx.fillRect(-26, -33, 36, 4.5);

      // Lambung kapal navy & garis lunas bawah
      ctx.fillStyle = "#1f3c8f";
      ctx.beginPath();
      ctx.moveTo(-48, -14);
      ctx.lineTo(52, -14);
      ctx.quadraticCurveTo(45, 7, 28, 11);
      ctx.lineTo(-34, 11);
      ctx.quadraticCurveTo(-45, 4, -48, -14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Garis putih di lambung
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-43, -5);
      ctx.lineTo(46, -5);
      ctx.stroke();

      // Pendaran lampu sorot kapal saat malam
      if (pal.night > 0.45) {
        const beam = ctx.createLinearGradient(44, -18, 115, 2);
        beam.addColorStop(0, `rgba(254, 240, 138, ${0.42 * pal.night})`);
        beam.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(44, -18);
        ctx.lineTo(118, -6);
        ctx.lineTo(112, 14);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();

      // 8) Indikator ruang aman di bawah lunas kapal
      const clearanceM = Math.max(0.05, Number((sim.smoothDepth - 0.55).toFixed(2)));
      ctx.strokeStyle = isDangerShallow ? "#fca5a5" : "#6ee7b7";
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(boatX, keelY + 2);
      ctx.lineTo(boatX, barTopY);
      ctx.stroke();
      ctx.setLineDash([]);

      if (clearancePx >= 8) {
        ctx.font = "700 10.5px 'Plus Jakarta Sans', system-ui, sans-serif";
        ctx.fillStyle = isDangerShallow ? "#fecaca" : "#d1fae5";
        const label = isDangerShallow
          ? `Tipis (+${clearanceM.toLocaleString("id-ID", { minimumFractionDigits: 2 })} m dari dasar!)`
          : `Aman (+${clearanceM.toLocaleString("id-ID", { minimumFractionDigits: 2 })} m di atas dasar)`;
        ctx.fillText(label, boatX + 12, lerp(keelY + 2, barTopY, 0.55));
      }
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      sim.w = Math.max(280, rect.width);
      sim.h = Math.max(compact ? 160 : 184, rect.height);
      canvas.width = Math.round(sim.w * dpr);
      canvas.height = Math.round(sim.h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderScene();
    };

    let rafId = 0;
    let lastTs = 0;
    const tick = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;

      sim.elapsed += dt;
      // Interpolasi lembut saat pengguna menggeser jam sehingga naik/turun air & langit terlihat hidup
      sim.smoothHour = lerp(sim.smoothHour, targetRef.current.hour, Math.min(1, dt * 6));
      sim.smoothDepth = lerp(sim.smoothDepth, targetRef.current.depthM, Math.min(1, dt * 5));
      sim.smoothWave = lerp(sim.smoothWave, targetRef.current.waveM, Math.min(1, dt * 5));

      renderScene();
      if (!reducedMotion) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    if (!reducedMotion) {
      rafId = requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [compact]);

  const statusPillClass =
    estuaryStatus === "aman"
      ? "bg-emerald-500/90 text-white"
      : estuaryStatus === "hati-hati"
        ? "bg-amber-400 text-[#0e1636]"
        : "bg-red-500 text-white";

  return (
    <div
      ref={wrapRef}
      className={`relative w-full overflow-hidden rounded-2xl border border-navy-200/80 bg-[#132b63] shadow-inner ${
        compact ? "h-44 sm:h-48" : "h-48 sm:h-52"
      }`}
    >
      <canvas
        ref={canvasRef}
        className="block size-full"
        aria-label={`Animasi kapal di alur muara pada tinggi air ${formatMeter(depthM)} dengan ombak ${waveM.toFixed(1)} m`}
      />

      {/* Overlay badge informatif singkat */}
      <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-950/65 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-xs">
          <span>{String(hour).padStart(2, "0")}:00 WIB</span>
          <span className="text-white/45">·</span>
          <span>Air {formatMeter(depthM)}</span>
          <span className="text-white/45">·</span>
          <span>{trend}</span>
        </span>

        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10.5px] font-extrabold shadow-xs ${statusPillClass}`}
        >
          {estuaryStatus === "aman"
            ? "Aman Keluar–Masuk"
            : estuaryStatus === "hati-hati"
              ? "Muara Mulai Dangkal"
              : "Surut · Hati-hati Kandas"}
        </span>
      </div>
    </div>
  );
}
