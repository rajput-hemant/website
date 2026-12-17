import type { Fill } from "./sign";

/**
 * How a tube lights, as a pure function of time since the switch. Neon
 * strikes after a stutter or two and is at full light at once (a touch
 * over, then settled). Argon-mercury strikes dim and lilac (the argon) and
 * comes up to its colour as the mercury vaporises. Switched off, the light
 * dies in a few hundredths of a second. Every stutter is placed from the
 * sign's seed, so a sign always lights the same way.
 */
export type Glow = {
  /** Light, 0 to about 1.1. */
  level: number;
  /** 0: argon's lilac, 1: the gas's own colour. */
  colour: number;
  /** Nothing more will change. */
  done: boolean;
};

/** Seconds until each kind of tube has settled. */
export const SETTLE: Readonly<Record<Fill["warm"], number>> = {
  neon: 0.9,
  mercury: 2.4,
};
export const COOL = 0.18;

/** A small seeded fraction, 0 to 1, from an index and a salt. */
function jitter(seed: number, salt: number): number {
  let h = (seed * 2654435761 + salt * 40503) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return ((h >>> 0) % 1000) / 1000;
}

/** Stutters already placed, per seed: a strike reads them every frame. */
const placed = new Map<number, readonly [number, number, number][]>();

/** The stutters before a strike: [start, end, level], seconds. */
export function stutters(seed: number): readonly [number, number, number][] {
  const known = placed.get(seed);
  if (known) return known;
  const made = place(seed);
  if (placed.size > 256) placed.clear();
  placed.set(seed, made);
  return made;
}

function place(seed: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  let t = 0.02 + jitter(seed, 1) * 0.04;
  const count = 2 + Math.floor(jitter(seed, 2) * 2);
  for (let i = 0; i < count; i++) {
    const on = 0.025 + jitter(seed, 10 + i) * 0.04;
    const level = 0.35 + jitter(seed, 20 + i) * 0.5;
    out.push([t, t + on, level]);
    t += on + 0.04 + jitter(seed, 30 + i) * 0.07;
  }
  return out;
}

/** When the tube strikes for good, after its stutters. */
export function strikeAt(seed: number): number {
  const last = stutters(seed).at(-1);
  return (last ? last[1] : 0) + 0.05;
}

export function glowAt(
  t: number,
  warm: Fill["warm"],
  seed: number,
  out: Glow
): Glow {
  if (t < 0) {
    out.level = 0;
    out.colour = 0;
    out.done = false;
    return out;
  }
  const strike = strikeAt(seed);
  const mercury = warm === "mercury";
  if (t >= SETTLE[warm]) {
    out.level = 1;
    out.colour = 1;
    out.done = true;
    return out;
  }
  out.done = false;
  if (t < strike) {
    out.level = 0;
    out.colour = 0;
    for (const [a, b, level] of stutters(seed)) {
      if (t >= a && t < b) out.level = mercury ? level * 0.45 : level;
    }
    return out;
  }
  const s = t - strike;
  const span = SETTLE[warm] - strike;
  if (mercury) {
    // Dim and lilac, coming up to its colour as the vapour rises.
    const k = Math.min(1, s / span);
    const eased = 1 - (1 - k) * (1 - k);
    out.level = 0.4 + 0.6 * eased;
    out.colour = eased;
    return out;
  }
  // Neon: full at once, a little over, then settled.
  const k = Math.min(1, s / span);
  out.level = 1 + 0.14 * Math.exp(-s * 7) * Math.cos(s * 22) * (1 - k);
  out.colour = 1;
  return out;
}

/** Light while a tube dies after the switch, `t` seconds on, from `from`. */
export function coolAt(t: number, from: number): number {
  if (t >= COOL) return 0;
  return from * Math.exp(-t * 28);
}
