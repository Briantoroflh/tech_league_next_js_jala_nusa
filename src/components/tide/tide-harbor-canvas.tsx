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
  waveSimulated?: boolean;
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
  waveBack: string;
  waveMid: string;
  waveFront: string;
  waterDeep: string;
  foam: string;
  night: number;
}

const HOUR_STOPS: SkyStops[] = [
  {
    h: 0,
    top: "#09122c",
    low: "#1c3368",
    waveBack: "#224685",
    waveMid: "#18376d",
    waveFront: "#112854",
    waterDeep: "#07132f",
    foam: "#bae6fd",
    night: 1,
  },
  {
    h: 4.5,
    top: "#172756",
    low: "#8a5f88",
    waveBack: "#365794",
    waveMid: "#25437c",
    waveFront: "#18305e",
    waterDeep: "#0c1b3e",
    foam: "#f5d0fe",
    night: 0.68,
  },
  {
    h: 6,
    top: "#2d6bc8",
    low: "#ffb978",
    waveBack: "#4987cc",
    waveMid: "#2969b2",
    waveFront: "#1c4d8f",
    waterDeep: "#0f2e66",
    foam: "#fff7ed",
    night: 0.08,
  },
  {
    h: 12,
    top: "#1b63ce",
    low: "#9fd4ff",
    waveBack: "#3c97de",
    waveMid: "#1f78c4",
    waveFront: "#14599c",
    waterDeep: "#0c3875",
    foam: "#ffffff",
    night: 0,
  },
  {
    h: 16.5,
    top: "#2958b3",
    low: "#f7be85",
    waveBack: "#4778b8",
    waveMid: "#275899",
    waveFront: "#1a3f78",
    waterDeep: "#0d2552",
    foam: "#ffedd5",
    night: 0.14,
  },
  {
    h: 18,
    top: "#24255c",
    low: "#ff8c52",
    waveBack: "#5d4982",
    waveMid: "#393870",
    waveFront: "#232859",
    waterDeep: "#0f153a",
    foam: "#fed7aa",
    night: 0.6,
  },
  {
    h: 20,
    top: "#0f1a42",
    low: "#21366b",
    waveBack: "#224685",
    waveMid: "#18376d",
    waveFront: "#112854",
    waterDeep: "#07132f",
    foam: "#bae6fd",
    night: 0.95,
  },
  {
    h: 24,
    top: "#09122c",
    low: "#1c3368",
    waveBack: "#224685",
    waveMid: "#18376d",
    waveFront: "#112854",
    waterDeep: "#07132f",
    foam: "#bae6fd",
    night: 1,
  },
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
    waveBack: lerpColor(a.waveBack, b.waveBack, t),
    waveMid: lerpColor(a.waveMid, b.waveMid, t),
    waveFront: lerpColor(a.waveFront, b.waveFront, t),
    waterDeep: lerpColor(a.waterDeep, b.waterDeep, t),
    foam: lerpColor(a.foam, b.foam, t),
    night: lerp(a.night, b.night, t),
  };
}

interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

export function TideHarborCanvas({
  hour,
  depthM,
  waveM,
  trend,
  estuaryStatus,
  compact = false,
  waveSimulated = false,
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
      splashCooldown: 0.4,
      w: 640,
      h: compact ? 188 : 224,
    };

    const stars = Array.from({ length: 28 }, (_, idx) => ({
      x: ((idx * 37) % 95) / 100 + 0.02,
      y: ((idx * 53) % 34) / 100 + 0.04,
      r: 0.8 + (idx % 3) * 0.45,
      phase: idx * 0.9,
    }));

    const clouds = [
      { x: 0.16, y: 0.19, scale: 0.85, speed: 0.008 },
      { x: 0.56, y: 0.14, scale: 1.05, speed: 0.006 },
      { x: 0.86, y: 0.22, scale: 0.72, speed: 0.01 },
    ];

    const birds = [
      { x: 0.34, y: 0.24, speed: -0.026, phase: 0.2, scale: 0.9 },
      { x: 0.41, y: 0.28, speed: -0.021, phase: 2.1, scale: 0.72 },
    ];

    const splashes: SplashDrop[] = [];

    const spawnSpray = (x: number, y: number, count: number, boost: number) => {
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.2 + Math.random() * 0.62);
        const spd = (26 + Math.random() * 44) * boost;
        splashes.push({
          x: x + (Math.random() - 0.5) * 10,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.26,
          size: 1.3 + Math.random() * 1.7,
        });
      }
    };

    const renderScene = () => {
      const w = sim.w;
      const h = sim.h;
      const pal = getSkyPalette(sim.smoothHour);
      const isRising =
        targetRef.current.trend.includes("Naik") ||
        targetRef.current.trend.includes("Puncak");
      const currentFlowDir = isRising ? -1 : 1; // Pasang -> arus masuk ke dermaga (kiri), Surut -> keluar

      // 1) Langit bergradien
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.72);
      skyGrad.addColorStop(0, pal.top);
      skyGrad.addColorStop(1, pal.low);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Awan lembut bergerak pelan
      ctx.save();
      for (const c of clouds) {
        const cx = c.x * w;
        const cy = c.y * h;
        const r = 14 * c.scale;
        ctx.fillStyle =
          pal.night > 0.5
            ? `rgba(148, 163, 184, ${0.14 * (1.15 - pal.night * 0.4)})`
            : "rgba(255, 255, 255, 0.32)";
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(cx + r * 0.85, cy - r * 0.4, r * 1.1, Math.PI, Math.PI * 1.9);
        ctx.arc(cx + r * 1.95, cy - r * 0.1, r * 0.85, Math.PI * 1.15, Math.PI * 0.45);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // 2) Bintang & Bulan saat malam/subuh/senja, Matahari & Camar saat siang
      let lightX = w * 0.78;
      let lightIntensity = 0.35;
      if (pal.night > 0.25) {
        const starAlpha = clamp((pal.night - 0.25) / 0.65, 0, 1);
        for (const s of stars) {
          const twinkle = 0.55 + 0.45 * Math.sin(sim.elapsed * 2.1 + s.phase);
          ctx.fillStyle = `rgba(241, 245, 249, ${starAlpha * twinkle * 0.88})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        const mx = w * 0.84;
        const my = h * 0.21;
        lightX = mx;
        lightIntensity = starAlpha * 0.48;
        ctx.fillStyle = `rgba(191, 219, 254, ${starAlpha * 0.24})`;
        ctx.beginPath();
        ctx.arc(mx, my, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(248, 250, 252, ${starAlpha})`;
        ctx.beginPath();
        ctx.arc(mx, my, 12, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const dayRatio = clamp((sim.smoothHour - 5.5) / 13, 0, 1);
        const sunX = lerp(w * 0.26, w * 0.86, dayRatio);
        const sunArcY = h * 0.42 - Math.sin(dayRatio * Math.PI) * (h * 0.26);
        lightX = sunX;
        lightIntensity = 0.65;
        const halo = ctx.createRadialGradient(sunX, sunArcY, 4, sunX, sunArcY, 38);
        halo.addColorStop(0, "rgba(255, 251, 235, 0.88)");
        halo.addColorStop(0.45, "rgba(253, 224, 71, 0.3)");
        halo.addColorStop(1, "rgba(253, 224, 71, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunArcY, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(sunX, sunArcY, 13, 0, Math.PI * 2);
        ctx.fill();

        // Burung camar mengepak saat hari cerah
        ctx.strokeStyle = "rgba(30, 58, 138, 0.52)";
        ctx.lineCap = "round";
        for (const b of birds) {
          const bx = b.x * w;
          const by = b.y * h + Math.sin(sim.elapsed * 1.8 + b.phase) * 3;
          const flap = Math.sin(sim.elapsed * 5.2 + b.phase) * 4.5 * b.scale;
          const span = 10 * b.scale;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(bx - span, by - flap);
          ctx.quadraticCurveTo(bx - span * 0.45, by - 4 * b.scale - flap * 0.3, bx, by);
          ctx.quadraticCurveTo(bx + span * 0.45, by - 4 * b.scale - flap * 0.3, bx + span, by - flap);
          ctx.stroke();
        }
      }

      // 3) Skala kedalaman air muara + perhitungan ombak multi-lapis yang jelas terlihat
      const seabedY = h - 18;
      const maxMeterY = h * 0.34; // referensi 1.75 m
      const meterToY = (m: number) => {
        const ratio = clamp(m / 1.75, 0, 1.05);
        return lerp(seabedY, maxMeterY, ratio);
      };

      const baseWaterY = meterToY(sim.smoothDepth);
      const safeMarkY = meterToY(SAFE_ESTUARY_DEPTH_M);

      // Tinggi ombak nyata (Tenang ~5px, Sedang 1.0m ~11.5px, Kencang ~20px)
      const waveAmp = clamp(sim.smoothWave * 10.5, 4.2, 22);
      const waveSpeed = (1.85 + sim.smoothWave * 1.15) * currentFlowDir;
      const chop = clamp((sim.smoothWave - 0.6) * 0.28, 0.08, 0.42);

      // Fungsi profil ombak dengan puncak lebih tegas (mendekati ombak laut asli)
      const getWaveSurfaceY = (x: number, layer: 0 | 1 | 2) => {
        const layerOffset = layer === 0 ? -5.5 : layer === 1 ? 0 : 7.5;
        const ampScale = layer === 0 ? 0.68 : layer === 1 ? 1.0 : 1.12;
        const phaseOffset = layer === 0 ? -1.4 : layer === 1 ? 0 : 2.1;
        const speedMul = layer === 0 ? 0.72 : layer === 1 ? 1.0 : 1.28;
        const freq = layer === 0 ? 0.025 : layer === 1 ? 0.032 : 0.037;

        const t = sim.elapsed * waveSpeed * speedMul;
        const s1 = Math.sin(x * freq + t + phaseOffset);
        // Harmonik ke-2 bikin puncak ombak lebih menanjak & lembahnya melandai
        const s2 = Math.sin(x * freq * 2 - t * 0.45 + phaseOffset) * 0.32;
        const s3 = Math.cos(x * 0.068 + t * 1.3) * chop;

        return baseWaterY + layerOffset + (s1 + s2 + s3) * (waveAmp * ampScale);
      };

      // 4A) Ombak Lapis Belakang (di belakang kapal, memberi kedalaman perspektif)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6, h);
      for (let x = -6; x <= w + 6; x += 6) {
        ctx.lineTo(x, getWaveSurfaceY(x, 0));
      }
      ctx.lineTo(w + 6, h);
      ctx.closePath();
      ctx.fillStyle = pal.waveBack;
      ctx.fill();

      ctx.strokeStyle = pal.foam;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let x = -6; x <= w + 6; x += 6) {
        const y = getWaveSurfaceY(x, 0);
        if (x === -6) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // 4B) Ombak Lapis Tengah (permukaan utama yang mengangkat & menggoyangkan kapal)
      const midWaterGrad = ctx.createLinearGradient(0, baseWaterY - waveAmp, 0, h);
      midWaterGrad.addColorStop(0, pal.waveMid);
      midWaterGrad.addColorStop(1, pal.waterDeep);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-6, h);
      for (let x = -6; x <= w + 6; x += 6) {
        ctx.lineTo(x, getWaveSurfaceY(x, 1));
      }
      ctx.lineTo(w + 6, h);
      ctx.closePath();
      ctx.fillStyle = midWaterGrad;
      ctx.fill();

      // Kilau pantulan cahaya matahari/bulan mengikuti ombak
      ctx.clip();
      for (let r = 0; r < 4; r++) {
        const ry = lerp(baseWaterY + 8, seabedY - 14, r / 4);
        const halfW = 14 + r * 9;
        const sway = Math.sin(sim.elapsed * 2.4 + r * 1.5) * 8;
        const shimmerGrad = ctx.createLinearGradient(
          lightX + sway - halfW,
          ry,
          lightX + sway + halfW,
          ry,
        );
        shimmerGrad.addColorStop(0, "rgba(255,255,255,0)");
        shimmerGrad.addColorStop(0.5, `rgba(255,251,235,${lightIntensity * (0.45 - r * 0.08)})`);
        shimmerGrad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = shimmerGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(lightX + sway - halfW, ry);
        ctx.lineTo(lightX + sway + halfW, ry);
        ctx.stroke();
      }
      ctx.restore();

      // Garis buih putih puncak ombak tengah
      ctx.save();
      ctx.strokeStyle = pal.foam;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      for (let x = -6; x <= w + 6; x += 6) {
        const y = getWaveSurfaceY(x, 1);
        if (x === -6) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // 5) Gundukan Dasar Pasir & Karang Muara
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

      const barX = w * 0.56;
      const barTopY = seabedY - 9;
      ctx.fillStyle = "#7c6548";
      ctx.beginPath();
      ctx.ellipse(barX - 18, seabedY - 3, 18, 6, 0, Math.PI, 0);
      ctx.ellipse(barX + 14, seabedY - 2, 22, 7, 0, Math.PI, 0);
      ctx.fill();

      // 6) Dermaga & Tiang Skala Ketinggian Air (Sisi Kiri)
      const pierW = Math.min(118, w * 0.21);
      const deckY = maxMeterY - 6;

      ctx.fillStyle = "#334155";
      ctx.fillRect(18, deckY, 9, h - deckY);
      ctx.fillRect(pierW - 18, deckY, 9, h - deckY);

      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, deckY - 7, pierW + 8, 9);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(pierW - 4, deckY - 7, 12, 4);

      const gaugeX = pierW + 14;
      ctx.fillStyle = "rgba(15, 23, 42, 0.76)";
      ctx.fillRect(gaugeX - 3, maxMeterY - 8, 6, seabedY - maxMeterY + 12);

      ctx.fillStyle = "#10b981";
      ctx.fillRect(gaugeX - 2, maxMeterY - 4, 4, safeMarkY - maxMeterY + 4);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(gaugeX - 2, safeMarkY, 4, seabedY - safeMarkY);

      ctx.strokeStyle = "rgba(52, 211, 153, 0.85)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(gaugeX + 6, safeMarkY);
      ctx.lineTo(w - 12, safeMarkY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "700 10px 'Plus Jakarta Sans', system-ui, sans-serif";
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.fillText("1,0m Aman", gaugeX + 8, safeMarkY - 4);
      ctx.fillStyle = "rgba(253, 230, 138, 0.94)";
      ctx.fillText("0,5m", gaugeX + 8, meterToY(0.5) - 3);

      // 7) Kapal Nelayan KM Bahari 02 mengapung & mengayun mengikuti ombak tengah
      const boatX = clamp(w * 0.56, pierW + 96, w - 82);
      const boatSurfaceY = getWaveSurfaceY(boatX, 1);
      const slope = Math.atan2(
        getWaveSurfaceY(boatX + 14, 1) - getWaveSurfaceY(boatX - 14, 1),
        28,
      );
      const boatScale = clamp(w / 600, 0.8, 1.06);
      const hullDraftPx = 11 * boatScale;
      const keelY = boatSurfaceY + hullDraftPx;
      const clearancePx = Math.max(0, barTopY - keelY);
      const isDangerShallow = sim.smoothDepth < 0.84;

      ctx.save();
      ctx.translate(boatX, boatSurfaceY - 2 * boatScale);
      ctx.rotate(slope * 1.12);
      ctx.scale(boatScale, boatScale);

      // Tiang & bendera Merah-Putih
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-4, -18);
      ctx.lineTo(-4, -52);
      ctx.stroke();

      const flagWave = Math.sin(sim.elapsed * 5.6) * 1.5;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-4, -52, 14, 4.5 + flagWave * 0.15);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -47.5, 14, 4.5 + flagWave * 0.15);

      // Kabin kemudi
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-24, -30, 32, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = pal.night > 0.45 ? "#fde047" : "#38bdf8";
      ctx.fillRect(-19, -25, 9, 6);
      ctx.fillRect(-7, -25, 9, 6);

      ctx.fillStyle = "#ff6d00";
      ctx.fillRect(-26, -33, 36, 4.5);

      // Lambung kapal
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

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-43, -5);
      ctx.lineTo(46, -5);
      ctx.stroke();

      // Lampu sorot malam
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

      // 8) Ombak Lapis Depan (semi-transparan di depan lunas agar kapal tampak mengarungi ombak, dasar tetap terbaca!)
      ctx.save();
      const frontGrad = ctx.createLinearGradient(0, baseWaterY, 0, Math.min(h - 14, baseWaterY + 58));
      frontGrad.addColorStop(0, pal.waveFront);
      frontGrad.addColorStop(1, "rgba(15, 36, 84, 0)");

      ctx.beginPath();
      ctx.moveTo(-6, h);
      for (let x = -6; x <= w + 6; x += 6) {
        ctx.lineTo(x, getWaveSurfaceY(x, 2));
      }
      ctx.lineTo(w + 6, h);
      ctx.closePath();
      ctx.globalAlpha = 0.44;
      ctx.fillStyle = frontGrad;
      ctx.fill();

      // Puncak buih putih ombak depan yang tajam bergulung
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = pal.foam;
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      for (let x = -6; x <= w + 6; x += 6) {
        const y = getWaveSurfaceY(x, 2);
        if (x === -6) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Riak gelombang internal & garis arus Pasang Naik / Surut Turun
      ctx.globalAlpha = 0.46;
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        const rx = ((i * w) / 5 + sim.elapsed * 32 * currentFlowDir + w * 12) % w;
        const waveAtRx = getWaveSurfaceY(rx, 2);
        const ry = clamp(waveAtRx + 13 + (i % 2) * 8, baseWaterY + 12, seabedY - 12);
        if (ry < seabedY - 10) {
          ctx.beginPath();
          ctx.moveTo(rx - 12, ry);
          ctx.quadraticCurveTo(rx, ry - 3, rx + 14 * currentFlowDir + 4, ry);
          ctx.stroke();
        }
      }

      // Percikan cipratan air di tiang dermaga & haluan kapal
      for (const sp of splashes) {
        const alpha = Math.max(0, 1 - sp.life / sp.maxLife);
        ctx.globalAlpha = alpha * 0.9;
        ctx.fillStyle = pal.foam;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * (0.45 + alpha * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 9) Indikator ruang aman di bawah lunas kapal (tetap jelas terbaca)
      const clearanceM = Math.max(0.05, Number((sim.smoothDepth - 0.55).toFixed(2)));
      ctx.strokeStyle = isDangerShallow ? "#fca5a5" : "#6ee7b7";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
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
      sim.h = Math.max(compact ? 184 : 210, rect.height);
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
      sim.smoothHour = lerp(sim.smoothHour, targetRef.current.hour, Math.min(1, dt * 6));
      sim.smoothDepth = lerp(sim.smoothDepth, targetRef.current.depthM, Math.min(1, dt * 5));
      sim.smoothWave = lerp(sim.smoothWave, targetRef.current.waveM, Math.min(1, dt * 5));

      for (const c of clouds) {
        c.x += c.speed * dt;
        if (c.x > 1.2) c.x = -0.2;
      }
      for (const b of birds) {
        b.x += b.speed * dt;
        if (b.x < -0.1) b.x = 1.12;
      }

      // Cipratan berkala saat ombak sedang/tinggi mengenai haluan kapal & tiang dermaga
      sim.splashCooldown -= dt * clamp(sim.smoothWave, 0.5, 2.5);
      if (sim.splashCooldown <= 0) {
        const w = sim.w;
        const h = sim.h;
        const pierW = Math.min(118, w * 0.21);
        const boatX = clamp(w * 0.56, pierW + 96, w - 82);
        const seabedY = h - 18;
        const maxMeterY = h * 0.34;
        const waterBaseY = lerp(seabedY, maxMeterY, clamp(sim.smoothDepth / 1.75, 0, 1.05));
        const boost = clamp(sim.smoothWave * 0.72, 0.55, 1.5);
        const sprayCount = Math.round(clamp(sim.smoothWave * 3.5, 2, 7));

        spawnSpray(boatX + 38, waterBaseY - 2, sprayCount, boost);
        if (sim.smoothWave >= 0.85) {
          spawnSpray(pierW - 14, waterBaseY + 2, Math.max(2, sprayCount - 1), boost * 0.85);
        }
        sim.splashCooldown = 0.65 + Math.random() * 0.65;
      }

      for (let i = splashes.length - 1; i >= 0; i--) {
        const sp = splashes[i];
        sp.x += sp.vx * dt;
        sp.vy += 175 * dt;
        sp.y += sp.vy * dt;
        sp.life += dt;
        if (sp.life >= sp.maxLife) splashes.splice(i, 1);
      }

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

  const waveBadge =
    waveM >= 1.6
      ? "Tinggi"
      : waveM >= 0.85
        ? "Sedang"
        : "Tenang";

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-navy-200/80 bg-[#0d1f4d] shadow-inner">
      {/* Strip status rapi di atas kanvas agar animasi kapal & ombak tidak tertutup */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 bg-[#0c1b44] px-3 py-2 text-[10.5px] font-bold text-white">
        <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span>{String(hour).padStart(2, "0")}:00 WIB</span>
          <span className="text-white/35">·</span>
          <span>Air {formatMeter(depthM)}</span>
          <span className="text-white/35">·</span>
          <span className={waveM >= 1.6 ? "text-amber-300" : "text-sky-200"}>
            Ombak {waveM.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m ({waveBadge}
            {waveSimulated ? ", Uji" : ""})
          </span>
          <span className="hidden text-white/35 sm:inline">·</span>
          <span className="hidden text-sky-100/85 sm:inline">{trend}</span>
        </span>

        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${statusPillClass}`}
        >
          {estuaryStatus === "aman"
            ? "Aman Keluar–Masuk"
            : estuaryStatus === "hati-hati"
              ? "Muara Mulai Dangkal"
              : "Surut · Hati-hati Kandas"}
        </span>
      </div>

      <div
        ref={wrapRef}
        className={`relative w-full bg-[#132b63] ${
          compact ? "h-44 sm:h-48" : "h-52 sm:h-56"
        }`}
      >
        <canvas
          ref={canvasRef}
          className="block size-full"
          aria-label={`Animasi kapal di alur muara pada tinggi air ${formatMeter(depthM)} dengan ombak ${waveM.toFixed(1)} m`}
        />
      </div>
    </div>
  );
}
