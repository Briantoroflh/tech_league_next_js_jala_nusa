export interface TideHourPoint {
  hour: number;
  timeLabel: string;
  mslM: number;
  depthM: number;
  waveM: number;
}

export interface TideForecastDataset {
  days: [TideHourPoint[], TideHourPoint[]];
  source: "open-meteo" | "fallback";
  checkedAtWib: string;
}

// Referensi kedalaman muara/dermaga Teluk Pelabuhanratu terhadap Mean Sea Level (MSL) Open-Meteo
export const HARBOR_ZERO_OFFSET_M = 0.7;
export const SAFE_ESTUARY_DEPTH_M = 1.0;

/**
 * Pola pasang surut semi-diurnal fallback saat offline, dikalibrasi dengan
 * observasi Open-Meteo Teluk Pelabuhanratu (-7.05, 106.47).
 */
export function getFallbackTideDays(): [TideHourPoint[], TideHourPoint[]] {
  const buildDay = (phaseShiftHours: number, waveBase: number): TideHourPoint[] =>
    Array.from({ length: 24 }, (_, hour) => {
      const h = hour + phaseShiftHours;
      const semidiurnal = 0.39 * Math.cos(((h + 1.4) * Math.PI * 2) / 12.42);
      const diurnal = 0.14 * Math.sin(((h - 14) * Math.PI * 2) / 24);
      const mslM = Number((0.41 + semidiurnal + diurnal).toFixed(2));
      const depthM = Number(Math.max(0.15, mslM + HARBOR_ZERO_OFFSET_M).toFixed(2));
      const waveM = Number((waveBase + 0.04 * Math.sin((hour / 24) * Math.PI)).toFixed(2));
      return {
        hour,
        timeLabel: `${String(hour).padStart(2, "0")}:00`,
        mslM,
        depthM,
        waveM,
      };
    });

  return [buildDay(0, 1.04), buildDay(0.85, 0.96)];
}

export async function fetchPelabuhanratuTide(): Promise<TideForecastDataset> {
  const fallbackDays = getFallbackTideDays();
  const checkedAtWib =
    new Date().toLocaleTimeString("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
    }).replace(".", ":") + " WIB";

  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      "https://marine-api.open-meteo.com/v1/marine?latitude=-7.05&longitude=106.47&hourly=sea_level_height_msl,wave_height&forecast_days=2&timezone=Asia%2FJakarta",
      { signal: controller.signal },
    );
    window.clearTimeout(timeout);

    if (!res.ok) {
      return { days: fallbackDays, source: "fallback", checkedAtWib };
    }

    const json = (await res.json()) as {
      hourly?: {
        time?: string[];
        sea_level_height_msl?: Array<number | null>;
        wave_height?: Array<number | null>;
      };
    };

    const times = json.hourly?.time ?? [];
    const msls = json.hourly?.sea_level_height_msl ?? [];
    const waves = json.hourly?.wave_height ?? [];

    if (times.length < 48) {
      return { days: fallbackDays, source: "fallback", checkedAtWib };
    }

    const parseDay = (startOffset: number): TideHourPoint[] =>
      Array.from({ length: 24 }, (_, hour) => {
        const idx = startOffset + hour;
        const mslRaw = msls[idx];
        const waveRaw = waves[idx];
        const mslM =
          typeof mslRaw === "number"
            ? Number(mslRaw.toFixed(2))
            : fallbackDays[startOffset === 0 ? 0 : 1][hour].mslM;
        const depthM = Number(Math.max(0.15, mslM + HARBOR_ZERO_OFFSET_M).toFixed(2));
        const waveM =
          typeof waveRaw === "number"
            ? Number(waveRaw.toFixed(2))
            : fallbackDays[startOffset === 0 ? 0 : 1][hour].waveM;

        return {
          hour,
          timeLabel: `${String(hour).padStart(2, "0")}:00`,
          mslM,
          depthM,
          waveM,
        };
      });

    return {
      days: [parseDay(0), parseDay(24)],
      source: "open-meteo",
      checkedAtWib,
    };
  } catch {
    return { days: fallbackDays, source: "fallback", checkedAtWib };
  }
}

export function analyzeTideHour(hours: TideHourPoint[], hourIdx: number) {
  const safeIdx = Math.max(0, Math.min(hours.length - 1, hourIdx));
  const current = hours[safeIdx];
  const prev = hours[Math.max(0, safeIdx - 1)];
  const next = hours[Math.min(hours.length - 1, safeIdx + 1)];

  const diff = next.depthM - prev.depthM;
  let trend: "Pasang Naik" | "Surut Turun" | "Puncak Pasang" | "Surut Terendah";
  if (current.depthM >= next.depthM && current.depthM >= prev.depthM) {
    trend = "Puncak Pasang";
  } else if (current.depthM <= next.depthM && current.depthM <= prev.depthM) {
    trend = "Surut Terendah";
  } else {
    trend = diff >= 0 ? "Pasang Naik" : "Surut Turun";
  }

  let estuaryStatus: "aman" | "hati-hati" | "dangkal" = "aman";
  let estuaryMessage = "Muara dalam · Aman keluar–masuk & bersandar";
  if (current.depthM < 0.82) {
    estuaryStatus = "dangkal";
    estuaryMessage = "Air surut dangkal · Hati-hati kapal kandas di muara";
  } else if (current.depthM < SAFE_ESTUARY_DEPTH_M) {
    estuaryStatus = "hati-hati";
    estuaryMessage = "Air sedang · Cek kedalaman alur muara sebelum keluar";
  }

  const highest = [...hours].sort((a, b) => b.depthM - a.depthM)[0];
  const lowest = [...hours].sort((a, b) => a.depthM - b.depthM)[0];

  return {
    current,
    trend,
    estuaryStatus,
    estuaryMessage,
    highest,
    lowest,
  };
}

export function formatMeter(val: number): string {
  return `${val.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`;
}
