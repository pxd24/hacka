/** Small seeded PRNG (mulberry32): same seed, same scenario. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: readonly T[], seed: number): T[] {
  const r = rng(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Random number in [min, max] rounded to `step`. */
export function pick(r: () => number, min: number, max: number, step: number): number {
  const n = Math.round((min + r() * (max - min)) / step) * step;
  return Number(n.toFixed(6));
}

export const round = (n: number, dp: number) => Math.round(n * 10 ** dp) / 10 ** dp;

export const newSeed = () => Math.floor(Math.random() * 2 ** 31);
