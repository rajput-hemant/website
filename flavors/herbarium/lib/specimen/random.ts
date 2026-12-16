/** FNV-1a over UTF-16 code units: a slug always hashes to the same seed. */
export function hashString(text: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export type Rng = {
  /** Uniform in [0, 1). */
  next: () => number;
  /** Uniform in [a, b). */
  range: (a: number, b: number) => number;
  /** Uniform in [-1, 1). */
  signed: () => number;
  /** True with probability `p`. */
  chance: (p: number) => boolean;
};

/** Mulberry32: tiny, fast and good enough to grow a plant the same way twice. */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (a, b) => a + (b - a) * next(),
    signed: () => next() * 2 - 1,
    chance: (p) => next() < p,
  };
}
