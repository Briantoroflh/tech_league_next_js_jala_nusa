"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowRight, CheckCircle2, PlayCircle } from "lucide-react";

interface SkyKeyframe {
  t: number;
  skyTop: string;
  skyMid: string;
  skyLow: string;
  sunGlow: string;
  sunCore: string;
  cloudColor: string;
  cloudHighlight: string;
  hillFar: string;
  hillNear: string;
  waveBack: string;
  waveMid: string;
  waveFront: string;
  foamColor: string;
  foamAlpha: number;
  darkness: number;
}

const SKY_KEYFRAMES: SkyKeyframe[] = [
  {
    t: 0.0,
    skyTop: "#09122c",
    skyMid: "#12214a",
    skyLow: "#1d3266",
    sunGlow: "#3b82f6",
    sunCore: "#e2e8f0",
    cloudColor: "#1e305e",
    cloudHighlight: "#3b5185",
    hillFar: "#16244b",
    hillNear: "#101b3b",
    waveBack: "#152a59",
    waveMid: "#102147",
    waveFront: "#0a1633",
    foamColor: "#93c5fd",
    foamAlpha: 0.24,
    darkness: 1.0,
  },
  {
    t: 0.19,
    skyTop: "#162552",
    skyMid: "#37447a",
    skyLow: "#9e6a89",
    sunGlow: "#f9a8d4",
    sunCore: "#fde68a",
    cloudColor: "#5d4f7c",
    cloudHighlight: "#fbcfe8",
    hillFar: "#3d4070",
    hillNear: "#2b2f59",
    waveBack: "#39467a",
    waveMid: "#24315e",
    waveFront: "#152045",
    foamColor: "#fbcfe8",
    foamAlpha: 0.3,
    darkness: 0.78,
  },
  {
    t: 0.256,
    skyTop: "#316ed0",
    skyMid: "#68a1e5",
    skyLow: "#ffb870",
    sunGlow: "#ffd480",
    sunCore: "#fff3c4",
    cloudColor: "#f5cda6",
    cloudHighlight: "#fff1db",
    hillFar: "#5d6ca8",
    hillNear: "#46528f",
    waveBack: "#4c76bb",
    waveMid: "#2c58a3",
    waveFront: "#17387f",
    foamColor: "#dbeafe",
    foamAlpha: 0.48,
    darkness: 0.08,
  },
  {
    t: 0.37,
    skyTop: "#1e64cc",
    skyMid: "#4c98e8",
    skyLow: "#bfe0ff",
    sunGlow: "#fde68a",
    sunCore: "#fff9db",
    cloudColor: "#e2f0ff",
    cloudHighlight: "#ffffff",
    hillFar: "#4c7cb8",
    hillNear: "#37619c",
    waveBack: "#3b88d6",
    waveMid: "#2269ba",
    waveFront: "#13498f",
    foamColor: "#ffffff",
    foamAlpha: 0.56,
    darkness: 0.0,
  },
  {
    t: 0.5,
    skyTop: "#1658be",
    skyMid: "#3282dc",
    skyLow: "#8cc7f8",
    sunGlow: "#fef08a",
    sunCore: "#ffffff",
    cloudColor: "#dceeff",
    cloudHighlight: "#ffffff",
    hillFar: "#3e77b3",
    hillNear: "#285a94",
    waveBack: "#2b86d1",
    waveMid: "#1767b5",
    waveFront: "#0f478a",
    foamColor: "#ffffff",
    foamAlpha: 0.62,
    darkness: 0.0,
  },
  {
    t: 0.65,
    skyTop: "#2458b3",
    skyMid: "#5a83cb",
    skyLow: "#f7c188",
    sunGlow: "#fdba74",
    sunCore: "#fef08a",
    cloudColor: "#e8c4a7",
    cloudHighlight: "#ffedd5",
    hillFar: "#545f94",
    hillNear: "#3c4575",
    waveBack: "#3f6aa8",
    waveMid: "#274d8a",
    waveFront: "#163166",
    foamColor: "#ffedd5",
    foamAlpha: 0.48,
    darkness: 0.12,
  },
  {
    t: 0.745,
    skyTop: "#24255c",
    skyMid: "#8a3e6b",
    skyLow: "#ff8a4c",
    sunGlow: "#fb7185",
    sunCore: "#fde047",
    cloudColor: "#75385c",
    cloudHighlight: "#fdba74",
    hillFar: "#4e2f59",
    hillNear: "#362045",
    waveBack: "#7c4063",
    waveMid: "#4c2954",
    waveFront: "#28183e",
    foamColor: "#fed7aa",
    foamAlpha: 0.44,
    darkness: 0.58,
  },
  {
    t: 0.82,
    skyTop: "#131a40",
    skyMid: "#2a2b61",
    skyLow: "#663c69",
    sunGlow: "#c084fc",
    sunCore: "#f9a8d4",
    cloudColor: "#2c2b59",
    cloudHighlight: "#8c537e",
    hillFar: "#272652",
    hillNear: "#1b1b3d",
    waveBack: "#292957",
    waveMid: "#1b1f45",
    waveFront: "#101533",
    foamColor: "#c4b5fd",
    foamAlpha: 0.28,
    darkness: 0.9,
  },
  {
    t: 1.0,
    skyTop: "#09122c",
    skyMid: "#12214a",
    skyLow: "#1d3266",
    sunGlow: "#3b82f6",
    sunCore: "#e2e8f0",
    cloudColor: "#1e305e",
    cloudHighlight: "#3b5185",
    hillFar: "#16244b",
    hillNear: "#101b3b",
    waveBack: "#152a59",
    waveMid: "#102147",
    waveFront: "#0a1633",
    foamColor: "#93c5fd",
    foamAlpha: 0.24,
    darkness: 1.0,
  },
];

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function parseColor(colorStr: string) {
  if (!colorStr) return { r: 255, g: 255, b: 255 };
  if (colorStr.startsWith("#")) {
    const num = parseInt(colorStr.slice(1), 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  const parts = colorStr.match(/\d+/g);
  if (parts && parts.length >= 3) {
    return {
      r: parseInt(parts[0], 10),
      g: parseInt(parts[1], 10),
      b: parseInt(parts[2], 10),
    };
  }
  return { r: 255, g: 255, b: 255 };
}

function lerpColor(cA: string, cB: string, t: number) {
  const a = parseColor(cA);
  const b = parseColor(cB);
  return `rgb(${Math.round(lerp(a.r, b.r, t))}, ${Math.round(lerp(a.g, b.g, t))}, ${Math.round(lerp(a.b, b.b, t))})`;
}

function toRgba(colorStr: string, alpha: number) {
  const { r, g, b } = parseColor(colorStr);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

function getPaletteAtTime(tNorm: number) {
  const t = ((tNorm % 1) + 1) % 1;
  let a = SKY_KEYFRAMES[0];
  let b = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
  for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
    if (t >= SKY_KEYFRAMES[i].t && t <= SKY_KEYFRAMES[i + 1].t) {
      a = SKY_KEYFRAMES[i];
      b = SKY_KEYFRAMES[i + 1];
      break;
    }
  }
  const span = b.t - a.t || 1;
  const localT = clamp((t - a.t) / span, 0, 1);
  const s = localT * localT * (3 - 2 * localT);
  return {
    skyTop: lerpColor(a.skyTop, b.skyTop, s),
    skyMid: lerpColor(a.skyMid, b.skyMid, s),
    skyLow: lerpColor(a.skyLow, b.skyLow, s),
    sunGlow: lerpColor(a.sunGlow, b.sunGlow, s),
    sunCore: lerpColor(a.sunCore, b.sunCore, s),
    cloudColor: lerpColor(a.cloudColor, b.cloudColor, s),
    cloudHighlight: lerpColor(a.cloudHighlight, b.cloudHighlight, s),
    hillFar: lerpColor(a.hillFar, b.hillFar, s),
    hillNear: lerpColor(a.hillNear, b.hillNear, s),
    waveBack: lerpColor(a.waveBack, b.waveBack, s),
    waveMid: lerpColor(a.waveMid, b.waveMid, s),
    waveFront: lerpColor(a.waveFront, b.waveFront, s),
    foamColor: lerpColor(a.foamColor, b.foamColor, s),
    foamAlpha: lerp(a.foamAlpha, b.foamAlpha, s),
    darkness: lerp(a.darkness, b.darkness, s),
  };
}

interface MaritimeSceneProps {
  rightSlot?: React.ReactNode;
}

export function MaritimeScene({ rightSlot }: MaritimeSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const simRef = useRef({
    timeOfDay: 0.9,
    isPlaying: true,
    elapsed: 0,
    waveAmp: 1.0,
    waveSpeed: 1.0,
    pointerX: 0,
    pointerY: 0,
    smoothPointerX: 0,
    smoothPointerY: 0,
    width: 657,
    height: 540,
    spawnAtClick: null as ((localX: number, localY: number) => void) | null,
  });

  useEffect(() => {
    const heroScene = sceneRef.current;
    const canvas = canvasRef.current;
    if (!heroScene || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const state = simRef.current;
    state.isPlaying = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const stars = Array.from({ length: 52 }, () => ({
      x: Math.random(),
      y: 0.04 + Math.random() * 0.62,
      r: 0.65 + Math.random() * 1.45,
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.5,
    }));

    const shootingStars: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
    }> = [];
    let nextShootingStar = 4.2;

    const clouds = [
      { x: 0.08, y: 0.59, scale: 0.92, speed: 0.0082, opacity: 0.68 },
      { x: 0.72, y: 0.56, scale: 1.15, speed: 0.0064, opacity: 0.62 },
      { x: 0.42, y: 0.48, scale: 0.8, speed: 0.0095, opacity: 0.46 },
      { x: 0.88, y: 0.63, scale: 0.76, speed: 0.011, opacity: 0.54 },
    ];

    const birds = [
      { x: 0.56, y: 0.67, scale: 1.0, speed: -0.021, flapPhase: 0.0, bob: 0.0 },
      { x: 0.49, y: 0.71, scale: 0.76, speed: -0.018, flapPhase: 1.6, bob: 1.8 },
      { x: 0.62, y: 0.73, scale: 0.56, speed: -0.023, flapPhase: 3.0, bob: 3.1 },
      { x: 0.34, y: 0.69, scale: 0.68, speed: -0.017, flapPhase: 4.3, bob: 0.9 },
    ];

    const jumpingFishes: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      gravity: number;
      size: number;
      layer: number;
      waveIndex: number;
    }> = [];

    const splashParticles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
      layer: number;
    }> = [];

    let nextAutoFishTime = 2.4;
    let lastFishZone = -1;

    const getHorizonY = () => (state.width < 560 ? state.height * 0.74 : state.height * 0.735);

    const getWaveY = (x: number, t: number, layerIndex: number) => {
      const h = getHorizonY();
      const amp = state.waveAmp;
      const spd = state.waveSpeed;

      if (layerIndex === 0) {
        return (
          h +
          2 +
          Math.sin(x * 0.0115 + t * 0.78 * spd) * 7.2 * amp +
          Math.sin(x * 0.024 - t * 0.48 * spd + 1.1) * 2.8 * amp
        );
      }
      if (layerIndex === 1) {
        return (
          h +
          30 +
          Math.sin(x * 0.0145 - t * 1.18 * spd + 0.7) * 6.8 * amp +
          Math.cos(x * 0.031 + t * 0.86 * spd) * 2.8 * amp
        );
      }
      return (
        h +
        62 +
        Math.sin(x * 0.0175 + t * 1.52 * spd + 2.2) * 6.4 * amp +
        Math.sin(x * 0.038 - t * 1.1 * spd) * 2.5 * amp
      );
    };

    const getWaveSlope = (x: number, t: number, layerIndex: number) => {
      const dx = 4;
      return Math.atan2(
        getWaveY(x + dx, t, layerIndex) - getWaveY(x - dx, t, layerIndex),
        dx * 2,
      );
    };

    const spawnShootingStar = () => {
      shootingStars.push({
        x: state.width * (0.2 + Math.random() * 0.65),
        y: state.height * (0.06 + Math.random() * 0.26),
        vx: -(170 + Math.random() * 120),
        vy: 68 + Math.random() * 52,
        life: 0,
        maxLife: 0.62 + Math.random() * 0.35,
      });
    };

    const spawnSplash = (x: number, y: number, count = 7, intensity = 1, layer = 0) => {
      const depthScale = layer === 0 ? 0.76 : 1.0;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.16 + Math.random() * 0.68);
        const speed = (34 + Math.random() * 62) * intensity * depthScale;
        splashParticles.push({
          x: x + (Math.random() - 0.5) * 10,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.4 + Math.random() * 0.3,
          size: (1.3 + Math.random() * 1.9) * depthScale,
          layer,
        });
      }
    };

    const spawnJumpingFish = (customX: number | null = null, customLayer: number | null = null) => {
      const w = state.width;
      let startX: number;
      let layer: number;

      if (customX !== null) {
        startX = clamp(customX, w * 0.08, w * 0.92);
        layer = customLayer !== null ? customLayer : Math.random() < 0.5 ? 0 : 1;
      } else {
        const zones: Array<[number, number]> = [
          [0.09, 0.27],
          [0.3, 0.48],
          [0.52, 0.7],
          [0.74, 0.91],
        ];
        let zIdx = Math.floor(Math.random() * zones.length);
        if (zIdx === lastFishZone) {
          zIdx = (zIdx + 1 + Math.floor(Math.random() * (zones.length - 1))) % zones.length;
        }
        lastFishZone = zIdx;
        const [zMin, zMax] = zones[zIdx];
        startX = w * (zMin + Math.random() * (zMax - zMin));
        layer = Math.random() < 0.48 ? 0 : 1;
      }

      const dir =
        startX < w * 0.24 ? 1 : startX > w * 0.76 ? -1 : Math.random() < 0.5 ? -1 : 1;

      const depthScale = layer === 0 ? 0.76 : 1.02;
      const waveIndex = layer === 0 ? 1 : 2;
      const waterY = getWaveY(startX, state.elapsed, waveIndex);

      jumpingFishes.push({
        x: startX,
        y: waterY + 4,
        vx: dir * (56 + Math.random() * 34) * depthScale,
        vy: -(132 + Math.random() * 44) * depthScale,
        gravity: 365 * depthScale,
        size: (8.0 + Math.random() * 2.8) * depthScale,
        layer,
        waveIndex,
      });
      spawnSplash(startX, waterY, 6, 0.78, layer);
    };

    state.spawnAtClick = (localX: number, localY: number) => {
      const waterTop = getHorizonY() - 12;
      const midSplit = getHorizonY() + state.height * 0.08;
      const targetLayer = localY >= midSplit ? 1 : 0;

      if (localY >= waterTop) {
        spawnJumpingFish(localX, targetLayer);
        spawnSplash(localX, Math.max(waterTop + 8, localY), 8, 1.0, targetLayer);
      } else {
        spawnJumpingFish(localX, 0);
      }
    };

    type LightInfo = {
      x: number;
      y: number;
      color: string;
      intensity: number;
      isMoon: boolean;
    };

    const drawSkyAndCelestials = (palette: ReturnType<typeof getPaletteAtTime>): LightInfo => {
      const w = state.width;
      const h = state.height;
      const horizon = getHorizonY();
      const t = ((state.timeOfDay % 1) + 1) % 1;

      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizon + 18);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.46, palette.skyMid);
      skyGrad.addColorStop(0.84, lerpColor(palette.skyMid, palette.skyLow, 0.72));
      skyGrad.addColorStop(1, palette.skyLow);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      const starVis = clamp((palette.darkness - 0.36) / 0.54, 0, 1);
      if (starVis > 0.01) {
        ctx.save();
        for (const s of stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(state.elapsed * s.speed + s.phase);
          ctx.fillStyle = `rgba(241, 245, 249, ${starVis * twinkle * 0.85})`;
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const ss of shootingStars) {
          const p = ss.life / ss.maxLife;
          const alpha = Math.sin(p * Math.PI) * starVis;
          const tx = ss.x - ss.vx * 0.13;
          const ty = ss.y - ss.vy * 0.13;
          const grad = ctx.createLinearGradient(ss.x, ss.y, tx, ty);
          grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.6;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(ss.x, ss.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }
        ctx.restore();
      }

      const sunAngle = (t - 0.25) * Math.PI * 2;
      const sunSin = Math.sin(sunAngle);
      const sunCos = Math.cos(sunAngle);

      const isWide = w >= 960;
      const centerX = (isWide ? w * 0.51 : w * 0.5) + state.smoothPointerX * 10;
      const radiusX = isWide ? w * 0.055 : w * 0.27;
      const radiusY = horizon * (isWide ? 0.24 : 0.6);

      const sunX = centerX - sunCos * radiusX;
      const sunY = horizon - sunSin * radiusY;

      let lightInfo: LightInfo = {
        x: sunX,
        y: sunY,
        color: palette.sunCore,
        intensity: 0,
        isMoon: false,
      };

      if (sunSin > -0.2) {
        const sunVis = clamp((sunSin + 0.2) / 0.3, 0, 1);
        const sunR = clamp(Math.min(w, h) * 0.064, 24, 38);

        ctx.save();
        const warmth = clamp(1 - Math.abs(sunSin) * 1.5, 0, 1) * sunVis;
        if (warmth > 0.02) {
          const horizGlow = ctx.createRadialGradient(sunX, horizon, 10, sunX, horizon, w * 0.44);
          horizGlow.addColorStop(0, toRgba(palette.sunGlow, 0.42 * warmth));
          horizGlow.addColorStop(0.55, toRgba(palette.sunGlow, 0.14 * warmth));
          horizGlow.addColorStop(1, toRgba(palette.sunGlow, 0));
          ctx.fillStyle = horizGlow;
          ctx.fillRect(0, 0, w, horizon + 26);
        }

        const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.35, sunX, sunY, sunR * 3.4);
        halo.addColorStop(0, toRgba(palette.sunCore, 0.55 * sunVis));
        halo.addColorStop(0.45, toRgba(palette.sunGlow, 0.22 * sunVis));
        halo.addColorStop(1, toRgba(palette.sunGlow, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 3.4, 0, Math.PI * 2);
        ctx.fill();

        const rayAlpha = clamp((sunSin - 0.16) * 0.4, 0, 0.24) * sunVis;
        if (rayAlpha > 0.01) {
          ctx.save();
          ctx.translate(sunX, sunY);
          ctx.rotate(state.elapsed * 0.08);
          ctx.strokeStyle = `rgba(255, 251, 235, ${rayAlpha})`;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * (sunR * 1.28), Math.sin(a) * (sunR * 1.28));
            ctx.lineTo(Math.cos(a) * (sunR * 1.82), Math.sin(a) * (sunR * 1.82));
            ctx.stroke();
          }
          ctx.restore();
        }

        const discGrad = ctx.createRadialGradient(
          sunX - sunR * 0.2,
          sunY - sunR * 0.2,
          sunR * 0.1,
          sunX,
          sunY,
          sunR,
        );
        discGrad.addColorStop(0, "#fffdf2");
        discGrad.addColorStop(0.6, palette.sunCore);
        discGrad.addColorStop(1, palette.sunGlow);

        ctx.globalAlpha = sunVis;
        ctx.fillStyle = discGrad;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        lightInfo = {
          x: sunX,
          y: sunY,
          color: palette.sunGlow,
          intensity: sunVis * clamp(0.45 + (1 - sunSin) * 0.48, 0.42, 0.92),
          isMoon: false,
        };
      }

      const moonAngle = sunAngle + Math.PI;
      const moonSin = Math.sin(moonAngle);
      const moonCos = Math.cos(moonAngle);
      const moonX = centerX - moonCos * (isWide ? w * 0.055 : w * 0.26);
      const moonY = horizon - moonSin * (horizon * (isWide ? 0.24 : 0.56));

      if (moonSin > -0.14 && palette.darkness > 0.26) {
        const moonVis =
          clamp((moonSin + 0.14) / 0.34, 0, 1) * clamp((palette.darkness - 0.26) / 0.44, 0, 1);
        const moonR = clamp(Math.min(w, h) * 0.044, 18, 26);

        ctx.save();
        ctx.globalAlpha = moonVis;

        const outerHalo = ctx.createRadialGradient(
          moonX,
          moonY,
          moonR * 0.9,
          moonX,
          moonY,
          moonR * 4.5,
        );
        outerHalo.addColorStop(0, "rgba(191, 219, 254, 0.22)");
        outerHalo.addColorStop(0.38, "rgba(147, 197, 253, 0.09)");
        outerHalo.addColorStop(0.72, "rgba(96, 165, 250, 0.03)");
        outerHalo.addColorStop(1, "rgba(96, 165, 250, 0)");
        ctx.fillStyle = outerHalo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR * 4.5, 0, Math.PI * 2);
        ctx.fill();

        const innerGlow = ctx.createRadialGradient(
          moonX,
          moonY,
          moonR * 0.78,
          moonX,
          moonY,
          moonR * 1.55,
        );
        innerGlow.addColorStop(0, "rgba(241, 245, 249, 0.40)");
        innerGlow.addColorStop(1, "rgba(191, 219, 254, 0)");
        ctx.fillStyle = innerGlow;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR * 1.55, 0, Math.PI * 2);
        ctx.fill();

        const moonDisc = ctx.createRadialGradient(
          moonX - moonR * 0.26,
          moonY - moonR * 0.26,
          moonR * 0.15,
          moonX,
          moonY,
          moonR,
        );
        moonDisc.addColorStop(0, "#f8fafc");
        moonDisc.addColorStop(0.68, "#e2e8f0");
        moonDisc.addColorStop(1, "#cbd5e1");
        ctx.fillStyle = moonDisc;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.clip();
        const craters = [
          { dx: -0.28, dy: -0.18, r: 0.2, a: 0.13 },
          { dx: 0.24, dy: 0.16, r: 0.25, a: 0.11 },
          { dx: -0.04, dy: 0.34, r: 0.14, a: 0.1 },
          { dx: 0.22, dy: -0.28, r: 0.11, a: 0.09 },
        ];
        for (const c of craters) {
          ctx.fillStyle = `rgba(100, 116, 139, ${c.a})`;
          ctx.beginPath();
          ctx.arc(moonX + c.dx * moonR, moonY + c.dy * moonR, c.r * moonR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        ctx.restore();

        if (moonVis > 0.15) {
          lightInfo = {
            x: moonX,
            y: moonY,
            color: "#bfdbfe",
            intensity: moonVis * 0.56,
            isMoon: true,
          };
        }
      }

      const topLegibility = ctx.createLinearGradient(0, 0, 0, h * 0.45);
      topLegibility.addColorStop(0, "rgba(11, 24, 62, 0.20)");
      topLegibility.addColorStop(1, "rgba(11, 24, 62, 0)");
      ctx.fillStyle = topLegibility;
      ctx.fillRect(0, 0, w, h * 0.45);

      return lightInfo;
    };

    const drawClouds = (palette: ReturnType<typeof getPaletteAtTime>) => {
      const w = state.width;
      const h = state.height;

      ctx.save();
      for (const c of clouds) {
        const cx = c.x * w + state.smoothPointerX * 12 * c.scale;
        const cy = c.y * h + state.smoothPointerY * 4;
        const r = 19 * c.scale;
        const alpha = c.opacity * lerp(0.84, 0.34, palette.darkness);

        const grad = ctx.createLinearGradient(cx, cy - r * 1.4, cx, cy + r * 0.9);
        grad.addColorStop(0, toRgba(palette.cloudHighlight, alpha));
        grad.addColorStop(1, toRgba(palette.cloudColor, alpha * 0.72));
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.5, Math.PI * 1.5);
        ctx.arc(cx + r * 0.85, cy - r * 0.48, r * 1.15, Math.PI * 1.05, Math.PI * 1.92);
        ctx.arc(cx + r * 2.05, cy - r * 0.18, r * 0.92, Math.PI * 1.15, Math.PI * 2.0);
        ctx.arc(cx + r * 2.6, cy + r * 0.14, r * 0.68, Math.PI * 1.45, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    const drawCoastalHillsAndLighthouse = (palette: ReturnType<typeof getPaletteAtTime>) => {
      const w = state.width;
      const horizon = getHorizonY();
      const baseY = horizon + 52;
      const pFar = state.smoothPointerX * 3.5;
      const pNear = state.smoothPointerX * 6;

      ctx.save();

      const rightFarGrad = ctx.createLinearGradient(0, horizon - 30, 0, horizon + 26);
      rightFarGrad.addColorStop(0, lerpColor(palette.hillFar, palette.skyLow, 0.24));
      rightFarGrad.addColorStop(1, lerpColor(palette.hillFar, palette.waveBack, 0.35));
      ctx.fillStyle = rightFarGrad;

      ctx.beginPath();
      ctx.moveTo(w * 0.42 + pFar, baseY);
      ctx.lineTo(w * 0.42 + pFar, horizon + 28);
      ctx.bezierCurveTo(
        w * 0.51 + pFar,
        horizon + 12,
        w * 0.62 + pFar,
        horizon - 26,
        w * 0.74 + pFar,
        horizon - 22,
      );
      ctx.bezierCurveTo(
        w * 0.85 + pFar,
        horizon - 18,
        w * 0.93 + pFar,
        horizon - 25,
        w + 28,
        horizon - 10,
      );
      ctx.lineTo(w + 28, baseY);
      ctx.closePath();
      ctx.fill();

      const rightNearGrad = ctx.createLinearGradient(0, horizon - 16, 0, horizon + 28);
      rightNearGrad.addColorStop(0, palette.hillNear);
      rightNearGrad.addColorStop(1, lerpColor(palette.hillNear, palette.waveBack, 0.28));
      ctx.fillStyle = rightNearGrad;

      ctx.beginPath();
      ctx.moveTo(w * 0.54 + pNear, baseY);
      ctx.lineTo(w * 0.54 + pNear, horizon + 28);
      ctx.bezierCurveTo(
        w * 0.63 + pNear,
        horizon + 10,
        w * 0.74 + pNear,
        horizon - 13,
        w * 0.86 + pNear,
        horizon - 7,
      );
      ctx.quadraticCurveTo(w * 0.95 + pNear, horizon - 2, w + 28, horizon + 5);
      ctx.lineTo(w + 28, baseY);
      ctx.closePath();
      ctx.fill();

      const lhX = Math.max(46, w * 0.115) + pNear;
      const hillPeakY = horizon - 13;
      const leftCapeEnd = Math.max(138, w * 0.28) + pNear;

      ctx.fillStyle = lerpColor(palette.hillFar, palette.skyLow, 0.28);
      ctx.beginPath();
      ctx.moveTo(-28, baseY);
      ctx.lineTo(-28, horizon - 15);
      ctx.bezierCurveTo(
        leftCapeEnd * 0.36,
        horizon - 24,
        leftCapeEnd * 0.8,
        horizon - 12,
        leftCapeEnd * 1.18,
        horizon + 26,
      );
      ctx.lineTo(leftCapeEnd * 1.18, baseY);
      ctx.closePath();
      ctx.fill();

      const capeGrad = ctx.createLinearGradient(0, hillPeakY - 4, 0, horizon + 28);
      capeGrad.addColorStop(0, lerpColor(palette.hillNear, palette.skyLow, 0.08));
      capeGrad.addColorStop(1, palette.hillNear);
      ctx.fillStyle = capeGrad;

      ctx.beginPath();
      ctx.moveTo(-28, baseY);
      ctx.lineTo(-28, horizon - 5);
      ctx.bezierCurveTo(lhX * 0.45, horizon - 9, lhX - 28, hillPeakY - 1, lhX, hillPeakY);
      ctx.bezierCurveTo(
        lhX + 32,
        hillPeakY + 1,
        leftCapeEnd * 0.84,
        horizon + 8,
        leftCapeEnd,
        horizon + 28,
      );
      ctx.lineTo(leftCapeEnd, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = toRgba(palette.sunGlow, lerp(0.32, 0.12, palette.darkness));
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-28, horizon - 5);
      ctx.bezierCurveTo(lhX * 0.45, horizon - 9, lhX - 28, hillPeakY - 1, lhX, hillPeakY);
      ctx.bezierCurveTo(
        lhX + 32,
        hillPeakY + 1,
        leftCapeEnd * 0.8,
        horizon + 5,
        leftCapeEnd * 0.94,
        horizon + 18,
      );
      ctx.stroke();

      const lhBaseY = hillPeakY + 3;
      const lhTopY = lhBaseY - 22;
      const towerColor = lerpColor(palette.hillNear, palette.skyLow, 0.08);
      const duskBlend = clamp((palette.darkness - 0.25) / 0.45, 0, 1);
      ctx.fillStyle = towerColor;

      ctx.beginPath();
      ctx.moveTo(lhX - 13, lhBaseY + 1);
      ctx.lineTo(lhX - 13, lhBaseY - 5);
      ctx.lineTo(lhX - 9, lhBaseY - 8);
      ctx.lineTo(lhX - 5, lhBaseY - 5);
      ctx.lineTo(lhX - 5, lhBaseY + 1);
      ctx.closePath();
      ctx.fill();

      if (duskBlend > 0.01) {
        ctx.fillStyle = `rgba(254, 240, 138, ${0.92 * duskBlend})`;
        ctx.fillRect(lhX - 10.2, lhBaseY - 4, 2.3, 2.0);
      }

      ctx.fillStyle = towerColor;
      ctx.beginPath();
      ctx.moveTo(lhX - 4.0, lhBaseY + 1);
      ctx.lineTo(lhX - 2.4, lhTopY);
      ctx.lineTo(lhX + 2.4, lhTopY);
      ctx.lineTo(lhX + 4.0, lhBaseY + 1);
      ctx.closePath();
      ctx.fill();

      ctx.fillRect(lhX - 3.6, lhTopY - 1.4, 7.2, 1.6);

      ctx.fillStyle = lerpColor(
        toRgba(palette.skyLow, 0.82),
        "rgba(254, 249, 195, 0.98)",
        duskBlend,
      );
      ctx.fillRect(lhX - 1.9, lhTopY - 4.3, 3.8, 3.0);

      ctx.fillStyle = towerColor;
      ctx.beginPath();
      ctx.arc(lhX, lhTopY - 4.4, 2.8, Math.PI, 0);
      ctx.fill();

      if (duskBlend > 0.01) {
        const sweep = Math.sin(state.elapsed * 0.88);
        const beamLen = w * 0.42;
        const beamAngle = -0.04 + sweep * 0.12;

        ctx.save();
        ctx.translate(lhX, lhTopY - 2.8);
        const beamGrad = ctx.createLinearGradient(
          0,
          0,
          Math.cos(beamAngle) * beamLen,
          Math.sin(beamAngle) * beamLen,
        );
        beamGrad.addColorStop(0, `rgba(254, 240, 138, ${0.44 * duskBlend})`);
        beamGrad.addColorStop(0.55, `rgba(254, 240, 138, ${0.12 * duskBlend})`);
        beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = beamGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(beamAngle - 0.07) * beamLen, Math.sin(beamAngle - 0.07) * beamLen);
        ctx.lineTo(Math.cos(beamAngle + 0.07) * beamLen, Math.sin(beamAngle + 0.07) * beamLen);
        ctx.closePath();
        ctx.fill();

        const lampHalo = ctx.createRadialGradient(0, 0, 1, 0, 0, 9);
        lampHalo.addColorStop(0, `rgba(254, 249, 195, ${0.92 * duskBlend})`);
        lampHalo.addColorStop(1, "rgba(254, 240, 138, 0)");
        ctx.fillStyle = lampHalo;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const drawBirds = (palette: ReturnType<typeof getPaletteAtTime>) => {
      const w = state.width;
      const h = state.height;
      const nightFade = clamp((palette.darkness - 0.55) / 0.35, 0, 1);
      const birdAlpha = lerp(0.84, 0.22, nightFade);
      const birdColor = lerpColor("#2c4a86", "#94a3b8", palette.darkness * 0.85);

      ctx.save();
      ctx.strokeStyle = toRgba(birdColor, birdAlpha);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (const b of birds) {
        const bx = b.x * w + state.smoothPointerX * 9 * b.scale;
        const by = b.y * h + Math.sin(state.elapsed * 1.4 + b.bob) * 5 + state.smoothPointerY * 3;
        const s = b.scale;
        const flap = Math.sin(state.elapsed * 4.8 + b.flapPhase) * 6.5 * s;
        const span = 14 * s;

        ctx.lineWidth = Math.max(1.8, 3.0 * s);
        ctx.beginPath();
        ctx.moveTo(bx - span, by - flap);
        ctx.quadraticCurveTo(bx - span * 0.45, by - 6 * s - flap * 0.35, bx, by);
        ctx.quadraticCurveTo(bx + span * 0.45, by - 6 * s - flap * 0.35, bx + span, by - flap);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawWaterReflection = (layerIndex: number, lightInfo: LightInfo) => {
      if (!lightInfo || lightInfo.intensity <= 0.02) return;

      const h = state.height;
      const horizon = getHorizonY();
      const startY = horizon + layerIndex * 24;
      const endY = h;
      const lx = lightInfo.x;
      const isMoon = lightInfo.isMoon;
      const intensity = lightInfo.intensity;
      const layerDecay = layerIndex === 0 ? 1.0 : layerIndex === 1 ? 0.76 : 0.52;

      const rx = (isMoon ? 105 : 145) * (1 + layerIndex * 0.24);
      const ry = (endY - startY + 36) * 0.85;
      const baseAlpha = intensity * (isMoon ? 0.16 : 0.26) * layerDecay;

      ctx.save();
      ctx.translate(lx, startY + 6);
      ctx.scale(1, Math.max(0.25, ry / rx));
      const radialGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
      radialGlow.addColorStop(0, toRgba(lightInfo.color, baseAlpha));
      radialGlow.addColorStop(0.45, toRgba(lightInfo.color, baseAlpha * 0.42));
      radialGlow.addColorStop(0.78, toRgba(lightInfo.color, baseAlpha * 0.1));
      radialGlow.addColorStop(1, toRgba(lightInfo.color, 0));
      ctx.fillStyle = radialGlow;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const rows = layerIndex === 0 ? 4 : layerIndex === 1 ? 4 : 3;
      for (let r = 0; r < rows; r++) {
        const frac = (r + 0.45) / rows;
        const ryPos = lerp(startY + 4, endY - 5, frac);
        const sway =
          Math.sin(state.elapsed * (1.7 + r * 0.32) + layerIndex * 2.0 + r * 1.4) *
          (5 + frac * 10);
        const rowSpan = (22 + frac * (isMoon ? 38 : 54)) * (1 + layerIndex * 0.16);
        const segments = isMoon ? 3 : 2;

        for (let s = 0; s < segments; s++) {
          const segNorm = s / (segments - 1) - 0.5;
          const segX =
            lx +
            sway +
            segNorm * rowSpan * 1.15 +
            Math.sin(state.elapsed * 2.3 + s * 3 + r) * 4.5;
          const segHalfW =
            (8 + (1 - Math.abs(segNorm)) * 14) *
            (0.72 + 0.28 * Math.sin(state.elapsed * 2.9 + r * 1.8 + s));
          const shimmer = 0.42 + 0.58 * Math.sin(state.elapsed * 3.1 + r * 2.1 + s * 1.6);
          const segAlpha =
            intensity *
            shimmer *
            (isMoon ? 0.3 : 0.38) *
            layerDecay *
            (1 - frac * 0.32) *
            (1 - Math.abs(segNorm) * 0.4);

          const segGrad = ctx.createLinearGradient(segX - segHalfW, ryPos, segX + segHalfW, ryPos);
          segGrad.addColorStop(0, toRgba(lightInfo.color, 0));
          segGrad.addColorStop(0.5, toRgba(lightInfo.color, segAlpha));
          segGrad.addColorStop(1, toRgba(lightInfo.color, 0));

          ctx.strokeStyle = segGrad;
          ctx.lineWidth = isMoon ? 1.6 : 2.2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(segX - segHalfW, ryPos);
          ctx.lineTo(segX + segHalfW, ryPos);
          ctx.stroke();
        }
      }
    };

    const drawWaveLayer = (
      layerIndex: number,
      fillColor: string,
      foamColor: string,
      foamAlpha: number,
      lightInfo: LightInfo,
    ) => {
      const w = state.width;
      const h = state.height;
      const step = 10;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 10; x += step) {
        ctx.lineTo(x, getWaveY(x, state.elapsed, layerIndex));
      }
      ctx.lineTo(w + 10, h + 10);
      ctx.closePath();

      const topY = getHorizonY() + layerIndex * 26;
      const waveGrad = ctx.createLinearGradient(0, topY - 10, 0, h);
      waveGrad.addColorStop(0, fillColor);
      waveGrad.addColorStop(1, lerpColor(fillColor, "#08122b", 0.28));
      ctx.fillStyle = waveGrad;
      ctx.fill();

      ctx.save();
      ctx.clip();
      drawWaterReflection(layerIndex, lightInfo);
      ctx.restore();

      ctx.strokeStyle = toRgba(foamColor, foamAlpha);
      ctx.lineWidth = layerIndex === 0 ? 1.15 : 1.65;
      ctx.beginPath();
      for (let x = -10; x <= w + 10; x += step) {
        const y = getWaveY(x, state.elapsed, layerIndex);
        if (x === -10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (layerIndex >= 1) {
        ctx.strokeStyle = toRgba(foamColor, foamAlpha * 0.4);
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        const offsetY = layerIndex === 1 ? 14 : 17;
        for (let x = -10; x <= w + 10; x += step) {
          const y = getWaveY(x + 36, state.elapsed * 0.9, layerIndex) + offsetY;
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawSailboat = (palette: ReturnType<typeof getPaletteAtTime>) => {
      const w = state.width;
      const scale = clamp(w / 880, 0.74, 1.06);
      const anchorX = w < 520 ? w * 0.68 : w > 960 ? w * 0.46 : w * 0.72;
      const boatX = anchorX + Math.sin(state.elapsed * 0.45) * 14 + state.smoothPointerX * 8;

      const boatY = getWaveY(boatX, state.elapsed, 1) - 11 * scale;
      const slope = getWaveSlope(boatX, state.elapsed, 1);
      const tilt = slope * 0.9 + Math.sin(state.elapsed * 1.5) * 0.025 * state.waveAmp;
      const billow = (4.6 + Math.sin(state.elapsed * 2.2) * 2.0) * state.waveSpeed;

      const nightAmt = clamp(palette.darkness, 0, 1);
      const goldenAmt = clamp(1 - Math.abs(nightAmt - 0.34) * 2.4, 0, 1);

      ctx.save();
      ctx.translate(boatX, boatY);
      ctx.rotate(tilt);
      ctx.scale(scale, scale);

      ctx.strokeStyle = lerpColor("#1d2c5c", "#475569", nightAmt);
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(10, -118);
      ctx.stroke();

      const flagFlutter1 = Math.sin(state.elapsed * 4.4) * 1.6;
      const flagFlutter2 = Math.sin(state.elapsed * 4.4 - 1.3) * 2.4;
      const flagBaseTop = lerpColor("#ff8524", "#c2410c", nightAmt * 0.78);
      const flagTipCol = lerpColor(
        lerpColor("#ff9e44", "#fde047", goldenAmt * 0.35),
        "#9a3412",
        nightAmt * 0.82,
      );

      const flagGrad = ctx.createLinearGradient(10, -114, 33, -112);
      flagGrad.addColorStop(0, flagBaseTop);
      flagGrad.addColorStop(1, flagTipCol);

      ctx.fillStyle = flagGrad;
      ctx.beginPath();
      ctx.moveTo(10, -118);
      ctx.quadraticCurveTo(21, -119 + flagFlutter1, 32, -113.5 + flagFlutter2);
      ctx.quadraticCurveTo(21, -108.5 + flagFlutter1, 9.4, -109.5);
      ctx.closePath();
      ctx.fill();

      const sailLeftTop = lerpColor(
        lerpColor("#fff7eb", "#ffedd5", goldenAmt * 0.5),
        lerpColor("#94a3b8", palette.skyLow, 0.35),
        nightAmt * 0.72,
      );
      const sailLeftBot = lerpColor(
        lerpColor("#f2dfc8", "#fed7aa", goldenAmt * 0.4),
        lerpColor("#64748b", palette.waveMid, 0.45),
        nightAmt * 0.78,
      );
      const leftGrad = ctx.createLinearGradient(-56, -108, 2, -16);
      leftGrad.addColorStop(0, sailLeftTop);
      leftGrad.addColorStop(1, sailLeftBot);

      ctx.fillStyle = leftGrad;
      ctx.beginPath();
      ctx.moveTo(8, -110);
      ctx.quadraticCurveTo(-22 - billow * 0.7, -54, -64, -18);
      ctx.quadraticCurveTo(-26, -21, 0, -13);
      ctx.closePath();
      ctx.fill();

      const sailRightTop = lerpColor(
        lerpColor("#ffa347", "#fbbf24", goldenAmt * 0.28),
        "#c2410c",
        nightAmt * 0.76,
      );
      const sailRightBot = lerpColor("#f97316", "#9a3412", nightAmt * 0.8);
      const rightGrad = ctx.createLinearGradient(10, -102, 54, -14);
      rightGrad.addColorStop(0, sailRightTop);
      rightGrad.addColorStop(1, sailRightBot);

      ctx.fillStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(12, -102);
      ctx.quadraticCurveTo(36 + billow * 0.75, -52, 52, -14);
      ctx.quadraticCurveTo(28, -20, 4, -13);
      ctx.closePath();
      ctx.fill();

      const lampVis = clamp((nightAmt - 0.3) / 0.42, 0, 1);
      if (lampVis > 0.01) {
        const lampGlow = ctx.createRadialGradient(4, -26, 1, 4, -26, 34);
        lampGlow.addColorStop(0, `rgba(254, 240, 138, ${0.88 * lampVis})`);
        lampGlow.addColorStop(0.42, `rgba(251, 146, 60, ${0.3 * lampVis})`);
        lampGlow.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = lampGlow;
        ctx.beginPath();
        ctx.arc(4, -26, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 251, 235, ${lampVis})`;
        ctx.beginPath();
        ctx.arc(4, -26, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      const hullGrad = ctx.createLinearGradient(0, -14, 0, 22);
      hullGrad.addColorStop(0, lerpColor("#254694", "#1e356e", nightAmt));
      hullGrad.addColorStop(1, lerpColor("#15285c", "#0f1d42", nightAmt));
      ctx.fillStyle = hullGrad;
      ctx.beginPath();
      ctx.moveTo(-72, -12);
      ctx.quadraticCurveTo(2, 1, 70, -7);
      ctx.quadraticCurveTo(61, 13, 42, 19);
      ctx.quadraticCurveTo(-4, 24, -44, 15);
      ctx.quadraticCurveTo(-63, 6, -72, -12);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = toRgba("#eef4ff", lerp(0.92, 0.56, nightAmt));
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-66, -4);
      ctx.quadraticCurveTo(2, 8, 63, 1);
      ctx.stroke();

      const bounce = Math.sin(state.elapsed * 3.8) * 1.1;
      ctx.strokeStyle = toRgba(palette.foamColor, palette.foamAlpha * 0.92);
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-64, 11 + bounce);
      ctx.quadraticCurveTo(-24, 16 + bounce, 12, 12);
      ctx.moveTo(20, 13 - bounce * 0.6);
      ctx.quadraticCurveTo(46, 15 - bounce, 64, 9);
      ctx.stroke();

      ctx.restore();
    };

    const drawFishesAndSplashes = (
      palette: ReturnType<typeof getPaletteAtTime>,
      targetLayer: number,
    ) => {
      const nightFishBlend = clamp((palette.darkness - 0.32) / 0.48, 0, 1);
      const fishDark = lerpColor(
        lerpColor(palette.waveFront, "#0b1430", 0.28),
        lerpColor(palette.waveMid, "#94a3b8", 0.42),
        nightFishBlend,
      );
      const fishLight = lerpColor(
        lerpColor(palette.foamColor, palette.sunCore, 0.34),
        lerpColor("#cbd5e1", palette.foamColor, 0.5),
        nightFishBlend,
      );

      ctx.save();
      for (const fish of jumpingFishes) {
        if (fish.layer !== targetLayer) continue;

        const angle = Math.atan2(fish.vy, fish.vx);
        const facingLeft = fish.vx < 0;
        const s = fish.size;

        ctx.save();
        ctx.translate(fish.x, fish.y);
        ctx.rotate(angle);
        if (facingLeft) ctx.scale(1, -1);

        const bodyGrad = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.42);
        bodyGrad.addColorStop(0, fishDark);
        bodyGrad.addColorStop(0.68, lerpColor(fishDark, fishLight, 0.5));
        bodyGrad.addColorStop(1, fishLight);

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(s * 1.05, 0);
        ctx.quadraticCurveTo(s * 0.25, -s * 0.44, -s * 0.82, -s * 0.11);
        ctx.lineTo(-s * 0.92, 0);
        ctx.lineTo(-s * 0.82, s * 0.11);
        ctx.quadraticCurveTo(s * 0.25, s * 0.4, s * 1.05, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = fishDark;
        ctx.beginPath();
        ctx.moveTo(s * 0.22, -s * 0.26);
        ctx.quadraticCurveTo(-s * 0.08, -s * 0.6, -s * 0.28, -s * 0.24);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(-s * 0.78, 0);
        ctx.quadraticCurveTo(-s * 1.18, -s * 0.18, -s * 1.42, -s * 0.46);
        ctx.quadraticCurveTo(-s * 1.14, 0, -s * 1.42, s * 0.46);
        ctx.quadraticCurveTo(-s * 1.18, s * 0.18, -s * 0.78, 0);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = toRgba(fishLight, 0.58);
        ctx.lineWidth = Math.max(1, s * 0.1);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s * 0.55, s * 0.06);
        ctx.quadraticCurveTo(0, s * 0.18, -s * 0.46, s * 0.05);
        ctx.stroke();

        ctx.restore();
      }

      for (const p of splashParticles) {
        if (p.layer !== targetLayer) continue;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = toRgba(palette.foamColor, alpha * 0.85);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const update = (dt: number) => {
      state.elapsed += dt;
      state.smoothPointerX = lerp(state.smoothPointerX, state.pointerX, Math.min(1, dt * 4));
      state.smoothPointerY = lerp(state.smoothPointerY, state.pointerY, Math.min(1, dt * 4));

      if (state.isPlaying) {
        state.timeOfDay = (state.timeOfDay + dt / 40) % 1;
      }

      for (const c of clouds) {
        c.x += c.speed * state.waveSpeed * dt;
        if (c.x > 1.24) c.x = -0.26;
      }

      for (const b of birds) {
        b.x += b.speed * dt;
        if (b.x < -0.12) {
          b.x = 1.14;
          b.y = 0.67 + Math.random() * 0.09;
        }
      }

      const palNow = getPaletteAtTime(state.timeOfDay);
      if (palNow.darkness > 0.65) {
        nextShootingStar -= dt;
        if (nextShootingStar <= 0) {
          spawnShootingStar();
          nextShootingStar = 4.2 + Math.random() * 6.0;
        }
      }
      for (let i = shootingStars.length - 1; i >= 0; i--) {
        const ss = shootingStars[i];
        ss.x += ss.vx * dt;
        ss.y += ss.vy * dt;
        ss.life += dt;
        if (ss.life >= ss.maxLife) shootingStars.splice(i, 1);
      }

      if (state.isPlaying) {
        nextAutoFishTime -= dt;
        if (nextAutoFishTime <= 0) {
          spawnJumpingFish();
          nextAutoFishTime = 4.0 + Math.random() * 4.5;
        }
      }

      for (let i = jumpingFishes.length - 1; i >= 0; i--) {
        const f = jumpingFishes[i];
        f.x += f.vx * dt;
        f.vy += f.gravity * dt;
        f.y += f.vy * dt;
        const surfaceY = getWaveY(f.x, state.elapsed, f.waveIndex);
        if (f.vy > 0 && f.y >= surfaceY + 4) {
          spawnSplash(f.x, surfaceY, 7, 0.82, f.layer);
          jumpingFishes.splice(i, 1);
        }
      }

      for (let i = splashParticles.length - 1; i >= 0; i--) {
        const p = splashParticles[i];
        p.x += p.vx * dt;
        p.vy += 255 * dt;
        p.y += p.vy * dt;
        p.life += dt;
        if (p.life >= p.maxLife) splashParticles.splice(i, 1);
      }
    };

    const render = () => {
      const palette = getPaletteAtTime(state.timeOfDay);

      const lightInfo = drawSkyAndCelestials(palette);
      drawClouds(palette);
      drawCoastalHillsAndLighthouse(palette);
      drawBirds(palette);

      drawWaveLayer(0, palette.waveBack, palette.foamColor, palette.foamAlpha * 0.42, lightInfo);
      drawFishesAndSplashes(palette, 0);
      drawSailboat(palette);
      drawWaveLayer(1, palette.waveMid, palette.foamColor, palette.foamAlpha * 0.95, lightInfo);
      drawFishesAndSplashes(palette, 1);
      drawWaveLayer(2, palette.waveFront, palette.foamColor, palette.foamAlpha * 0.85, lightInfo);
    };

    const resizeCanvas = () => {
      const rect = heroScene.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = Math.max(280, rect.width);
      state.height = Math.max(440, rect.height);

      canvas.width = Math.round(state.width * dpr);
      canvas.height = Math.round(state.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render();
    };

    let rafId = 0;
    let lastTs = 0;
    const animate = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      render();
      rafId = requestAnimationFrame(animate);
    };

    resizeCanvas();
    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(heroScene);
    window.addEventListener("resize", resizeCanvas);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", resizeCanvas);
      state.spawnAtClick = null;
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.pointerX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    simRef.current.pointerY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
  };

  const handlePointerLeave = () => {
    simRef.current.pointerX = 0;
    simRef.current.pointerY = 0;
  };

  const handleSceneClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a, button")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    simRef.current.spawnAtClick?.(e.clientX - rect.left, e.clientY - rect.top);
  };

  return (
    <div
      ref={sceneRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleSceneClick}
      className="relative flex min-h-[540px] w-full select-none items-center overflow-hidden bg-[#2c66c4] text-white sm:min-h-[600px] lg:h-screen lg:min-h-[640px] lg:max-h-[780px]"
    >
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 block size-full" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#07122e]/65 via-[#07122e]/28 to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-linear-to-t from-[#07122e]/35 to-transparent"
      />

      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-[1320px] px-4 pb-24 pt-24 sm:px-8 sm:pb-28 sm:pt-28 lg:px-10 lg:pb-20 lg:pt-24">
        <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:gap-10">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#081333]/65 px-3.5 py-1.5 text-xs font-bold text-sky-50 backdrop-blur-md">
              <span className="size-2 rounded-full bg-emerald-400" aria-hidden />
              Aplikasi Pendamping Nelayan &amp; Posko Dermaga
            </span>

            <h1
              id="hero-title"
              className="mt-4 text-[34px] font-extrabold leading-[1.08] tracking-[-0.025em] [text-shadow:0_4px_24px_rgba(10,22,56,0.5)] sm:text-5xl xl:text-[54px]"
            >
              Melaut Lebih Aman,
              <br />
              Untung <span className="text-[#ffa94d]">Lebih Terukur.</span>
            </h1>

            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-white/95 [text-shadow:0_2px_14px_rgba(10,22,56,0.45)] sm:text-lg">
              Masukkan modal solar &amp; es—JalaNusa langsung menampilkan zona aman dari ombak
              tinggi, estimasi untung bersih, dan laporan otomatis ke Posko Telegram.
            </p>

            <div className="pointer-events-auto mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <a
                href="#simulasi"
                className="group inline-flex min-h-12 items-center justify-between gap-2.5 rounded-2xl bg-[#ff6d00] px-6 py-3.5 text-left text-sm font-extrabold text-[#0e1636] shadow-lg shadow-orange-600/35 transition hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 sm:justify-center sm:whitespace-nowrap sm:text-[15px]"
              >
                <PlayCircle className="size-4.5 shrink-0" aria-hidden />
                <span>Coba Simulasi Sekarang</span>
              </a>

              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl border border-white/35 bg-[#0b1536]/75 px-5 py-3.5 text-sm font-bold text-white shadow-sm backdrop-blur-md transition hover:bg-[#0b1536]/90"
              >
                <span>Buka Demo KM Bahari 02</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden />
              </Link>
            </div>

            <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-sky-50/95 [text-shadow:0_1px_10px_rgba(10,22,56,0.5)]">
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-300" aria-hidden />
                Gratis tanpa login
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-300" aria-hidden />
                Data ombak &amp; cuaca asli
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-300" aria-hidden />
                Mudah dibuka di HP
              </li>
            </ul>
          </div>

          {rightSlot && (
            <div className="pointer-events-auto hidden lg:block">{rightSlot}</div>
          )}
        </div>
      </div>
    </div>
  );
}
