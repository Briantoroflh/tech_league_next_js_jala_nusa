export const ZONE_FISH_ROTATION_MINUTES = 10;
export const ZONE_FISH_ROTATION_MS = ZONE_FISH_ROTATION_MINUTES * 60 * 1000;
export const FISH_PER_ZONE_COUNT = 2;

export interface ZoneRotationWindow {
  bucket: number;
  rotatedAt: string;
  nextRotationAt: string;
}

export function getRotationWindow(now: Date = new Date()): ZoneRotationWindow {
  const bucket = Math.floor(now.getTime() / ZONE_FISH_ROTATION_MS);
  const rotatedAtMs = bucket * ZONE_FISH_ROTATION_MS;
  const nextRotationAtMs = (bucket + 1) * ZONE_FISH_ROTATION_MS;

  return {
    bucket,
    rotatedAt: new Date(rotatedAtMs).toISOString(),
    nextRotationAt: new Date(nextRotationAtMs).toISOString(),
  };
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Acak array secara deterministik berdasarkan seed bucket 10 menit. */
export function deterministicShuffle<T>(items: readonly T[], seedKey: string): T[] {
  const result = items.slice();
  const nextRandom = createMulberry32(hashSeed(seedKey));

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRandom() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}
