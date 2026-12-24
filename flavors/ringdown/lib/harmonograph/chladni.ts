import { hashString, sequence } from "./hash";

/**
 * The Lab's Chladni plate: a square brass plate clamped at its centre and
 * strewn with sand. Bowed at its rim it rings in one of its modes, and the
 * sand is thrown off the parts that move and gathers on the lines that
 * stand still (the nodal lines), drawing the mode. Each piece of apparatus
 * the experiments name is a place on the rim: bowed there, the plate rings
 * in the mode that name gives (seeded, so a name always draws the same).
 *
 * A mode of the free square plate, after Ritz: two standing waves at
 * right angles, (m, n) and (n, m), added or taken one from the other,
 * on the plate's own coordinates 0..1 across and down.
 */
export type Mode = { m: number; n: number; sign: 1 | -1 };

/** A place on the rim: what it is called, the mode it rings, and who used it. */
export type Notch = {
  name: string;
  mode: Mode;
  /** Where on the rim it stands, 0 (left) to 1 (right) along the foot. */
  at: number;
  /** The experiments that used it, by their numbers. */
  used: readonly number[];
};

/** A name's mode: m 1 to 4, n one to three above it, and the sum or the difference. */
export function modeFor(name: string): Mode {
  const h = hashString(`plate:${name}`);
  const m = 1 + (h % 4);
  const n = m + 1 + ((h >>> 4) % 3);
  const sign = (h >>> 8) & 1 ? 1 : -1;
  return { m, n, sign };
}

/** "(2, 4)". */
export const modeText = (mode: Mode) => `(${mode.m}, ${mode.n})`;

/**
 * Every distinct piece of apparatus, in the order the experiments first
 * name it, each with its mode, its place on the rim and who used it.
 */
export function notchesFor(
  experiments: readonly { tags: readonly string[] }[]
): Notch[] {
  const seen = new Map<string, number[]>();
  experiments.forEach((e, i) => {
    for (const raw of e.tags) {
      const name = raw.trim();
      if (!name) continue;
      const used = seen.get(name);
      if (used) {
        if (!used.includes(i + 1)) used.push(i + 1);
      } else seen.set(name, [i + 1]);
    }
  });
  const names = [...seen.keys()];
  return names.map((name, i) => ({
    name,
    mode: modeFor(name),
    at: (i + 0.5) / names.length,
    used: seen.get(name) ?? [],
  }));
}

const PI = Math.PI;

/** The plate's displacement at (x, y) in the mode, about -2..2. */
export function displacement(mode: Mode, x: number, y: number): number {
  const { m, n, sign } = mode;
  return (
    Math.cos(n * PI * x) * Math.cos(m * PI * y) +
    sign * Math.cos(m * PI * x) * Math.cos(n * PI * y)
  );
}

/** Its slope at (x, y), written into `out` as [d/dx, d/dy]. */
export function slope(
  mode: Mode,
  x: number,
  y: number,
  out: Float32Array | number[]
) {
  const { m, n, sign } = mode;
  const cnx = Math.cos(n * PI * x);
  const snx = Math.sin(n * PI * x);
  const cmx = Math.cos(m * PI * x);
  const smx = Math.sin(m * PI * x);
  const cny = Math.cos(n * PI * y);
  const sny = Math.sin(n * PI * y);
  const cmy = Math.cos(m * PI * y);
  const smy = Math.sin(m * PI * y);
  out[0] = -n * PI * snx * cmy - sign * m * PI * smx * cny;
  out[1] = -m * PI * cnx * smy - sign * n * PI * cmx * sny;
}

/** Where the sand lies before the plate is first bowed: strewn evenly, seeded. */
export function strew(count: number, seed = 1): Float32Array {
  const next = sequence(hashString(`sand:${seed}`));
  const out = new Float32Array(count * 2);
  for (let i = 0; i < out.length; i++) out[i] = 0.02 + next() * 0.96;
  return out;
}

/**
 * Where each grain comes to rest in the mode: walked down the slope of
 * |displacement| from where it lies (Newton steps on the displacement,
 * each at most a twentieth of the plate) to the nearest nodal line, then
 * set a little to either side of it, as sand piles in a ridge, never off
 * the plate. Writes into `out`, allocates only its two-float scratch.
 */
export function settle(
  mode: Mode,
  from: Float32Array,
  out: Float32Array,
  seed = 1
): void {
  const g = [0, 0];
  const next = sequence(hashString(`ridge:${seed}:${mode.m}:${mode.n}`));
  const n = Math.floor(Math.min(from.length, out.length) / 2);
  for (let i = 0; i < n; i++) {
    let x = from[i * 2] ?? 0.5;
    let y = from[i * 2 + 1] ?? 0.5;
    for (let k = 0; k < 14; k++) {
      const z = displacement(mode, x, y);
      slope(mode, x, y, g);
      const gx = g[0] ?? 0;
      const gy = g[1] ?? 0;
      const g2 = gx * gx + gy * gy;
      if (g2 < 1e-6) {
        // A flat crest: nudge off it and walk on.
        x += (next() - 0.5) * 0.04;
        y += (next() - 0.5) * 0.04;
      } else {
        let sx = (z * gx) / g2;
        let sy = (z * gy) / g2;
        const len = Math.hypot(sx, sy);
        if (len > 0.05) {
          sx *= 0.05 / len;
          sy *= 0.05 / len;
        }
        x -= sx;
        y -= sy;
      }
      x = Math.min(0.995, Math.max(0.005, x));
      y = Math.min(0.995, Math.max(0.005, y));
      if (Math.abs(z) < 0.004) break;
    }
    // The ridge: a little to either side of the line, more for a few.
    const spread = 0.0035 + next() * next() * 0.006;
    const a = next() * PI * 2;
    out[i * 2] = Math.min(0.995, Math.max(0.005, x + Math.cos(a) * spread));
    out[i * 2 + 1] = Math.min(0.995, Math.max(0.005, y + Math.sin(a) * spread));
  }
}

/** How long the sand takes to settle after a bow, in seconds. */
export const SETTLE_SECONDS = 1.6;

/**
 * Where a grain is `t` seconds into its run from `a` (where it lay) to `b`
 * (its place on the new lines): the plate throws it back toward `s`, its
 * own place in the even strewing (further for a harder bow, `jolt` 0..1),
 * and it comes down onto its line along the curve that throw makes,
 * hopping as it goes (hardest at first), eased so it arrives with no
 * speed. Every line fills, whatever pattern the sand left. `phase` keeps
 * each grain's hops its own. Writes [x, y] into `out`.
 */
export function grainAt(
  a: readonly [number, number],
  s: readonly [number, number],
  b: readonly [number, number],
  t: number,
  phase: number,
  jolt: number,
  out: Float32Array | number[]
) {
  const u = Math.min(1, Math.max(0, t / SETTLE_SECONDS));
  // Ease out (cubic): fast off the antinode, slow onto the line.
  const e = 1 - (1 - u) ** 3;
  const reach = 0.45 + 0.55 * Math.min(1, Math.max(0, jolt));
  const cx = a[0] + (s[0] - a[0]) * reach;
  const cy = a[1] + (s[1] - a[1]) * reach;
  const k0 = (1 - e) * (1 - e);
  const k1 = 2 * (1 - e) * e;
  const k2 = e * e;
  const hop = (1 - u) ** 2 * (0.006 + 0.016 * jolt);
  const w = 38 + phase * 9;
  out[0] =
    k0 * a[0] + k1 * cx + k2 * b[0] + Math.sin(w * t + phase * 6.283) * hop;
  out[1] =
    k0 * a[1] + k1 * cy + k2 * b[1] + Math.cos(w * 1.3 * t + phase * 4.1) * hop;
}
