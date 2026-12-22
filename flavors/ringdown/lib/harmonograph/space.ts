import { reachOf, type Figure, type Swing } from "./figure";
import { hashString, sequence } from "./hash";

/**
 * The parameter space the projects index is drawn on: the frequency ratio
 * of the pen's two pendulums across, the damping per swing up. Every
 * figure is a point on that plane, and the two dials set a point too, so
 * turning them walks the plane and draws whatever figure is there. Both
 * axes run 0 to 1 on the plot ("u" across, "v" up).
 */

/** The ratio axis: unison to the octave, with a margin either side. */
export const RATIO_MIN = 0.94;
export const RATIO_MAX = 2.06;

/** The damping axis is logarithmic between these, per swing. */
export const DAMP_MIN = 0.008;
export const DAMP_MAX = 0.1;

/** A dial setting this close to a plate's point (in plot units) finds it. */
export const FIND = 0.03;

/** Ratios marked on the axis, as the catalogue writes them. */
export const RATIO_TICKS: readonly (readonly [number, number])[] = [
  [1, 1],
  [5, 4],
  [4, 3],
  [3, 2],
  [5, 3],
  [7, 4],
  [2, 1],
];

/** Damping values marked on the axis. */
export const DAMP_TICKS: readonly number[] = [0.01, 0.02, 0.03, 0.05, 0.1];

const clamp01 = (n: number) =>
  Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;

/**
 * The ratio of the faster pendulum to the slower (2 for 2 : 1), with its
 * mistuning: the catalogue's "across : along".
 */
export function ratioValue(f: Pick<Figure, "x" | "y">): number {
  const hi = Math.max(f.x.freq, f.y.freq);
  const lo = Math.min(f.x.freq, f.y.freq);
  return lo > 0 ? hi / lo : 1;
}

/** The mean damping per swing of the pen's two pendulums. */
export const dampValue = (f: Pick<Figure, "x" | "y">) =>
  (f.x.damp + f.y.damp) / 2;

export const ratioToU = (ratio: number) =>
  clamp01((ratio - RATIO_MIN) / (RATIO_MAX - RATIO_MIN));

export const uToRatio = (u: number) =>
  RATIO_MIN + clamp01(u) * (RATIO_MAX - RATIO_MIN);

const LOG_MIN = Math.log(DAMP_MIN);
const LOG_SPAN = Math.log(DAMP_MAX) - LOG_MIN;

export const dampToV = (damp: number) =>
  damp > 0 ? clamp01((Math.log(damp) - LOG_MIN) / LOG_SPAN) : 0;

export const vToDamp = (v: number) => Math.exp(LOG_MIN + clamp01(v) * LOG_SPAN);

export type Point = {
  /** The figure's index (its plate, from 0). */
  index: number;
  u: number;
  v: number;
};

/**
 * Every figure as a point on the plot. Two figures can share a setting
 * (same tools, status and years): the later is set a hair aside, round
 * the first, so each stays a point the dials can find.
 */
export function pointsOf(figures: readonly Figure[]): Point[] {
  const out: Point[] = [];
  for (const f of figures) {
    let u = ratioToU(ratioValue(f));
    let v = dampToV(dampValue(f));
    const next = sequence(hashString(`space|${f.slug}|${f.index}`));
    for (let tries = 0; tries < 12; tries++) {
      const clash = out.some((p) => Math.hypot(p.u - u, p.v - v) < FIND * 1.6);
      if (!clash) break;
      const a = next() * Math.PI * 2;
      u = clamp01(u + Math.cos(a) * FIND * 1.7);
      v = clamp01(v + Math.sin(a) * FIND * 1.7);
    }
    out.push({ index: f.index, u, v });
  }
  return out;
}

/** The point nearest a setting, and how far it is; -1 with none. */
export function nearest(
  points: readonly Point[],
  u: number,
  v: number
): { index: number; distance: number } {
  let index = -1;
  let distance = Number.POSITIVE_INFINITY;
  for (const p of points) {
    const d = Math.hypot(p.u - u, p.v - v);
    if (d < distance) {
      distance = d;
      index = p.index;
    }
  }
  return { index, distance };
}

/** The plate a setting finds, when it is close enough to one; else -1. */
export function found(points: readonly Point[], u: number, v: number): number {
  const n = nearest(points, u, v);
  return n.distance <= FIND ? n.index : -1;
}

/** Swings with the pen down for a figure set on the dials. */
export const DIAL_SWINGS = 60;

/**
 * The figure the dials set: two pendulums at the ratio and damping read
 * off the plot. Its phases come from the nearest plate, so walking toward
 * a plate turns the drawing into that plate's own figure, and a found
 * plate draws exactly its figure (`figure` is returned as it is).
 */
export function dialFigure(
  u: number,
  v: number,
  near: Figure | null,
  isFound: boolean
): Figure {
  if (near && isFound) return near;
  const ratio = uToRatio(u);
  const damp = vToDamp(v);
  const swings = DIAL_SWINGS;
  const x: Swing = {
    amp: near?.x.amp ?? 0.92,
    freq: 1,
    phase: near?.x.phase ?? 0.4,
    damp: damp * 0.97,
  };
  const y: Swing = {
    amp: near?.y.amp ?? 0.92,
    freq: 1 / ratio,
    phase: near?.y.phase ?? 1.9,
    damp: damp * 1.03,
  };
  return {
    index: -1,
    slug: "",
    name: "",
    status: "",
    year: null,
    featured: false,
    ratio: nearestRatio(ratio),
    x,
    y,
    table: null,
    swings,
    years: 0,
    rest: Math.exp(-damp * swings),
    reach: reachOf({ x, y, table: null }),
    seed: 0,
  };
}

/** The tick ratio nearest a value (ticks are a : b, worth a / b). */
export function nearestRatio(ratio: number): readonly [number, number] {
  let best = RATIO_TICKS[0] ?? [1, 1];
  let gap = Number.POSITIVE_INFINITY;
  for (const t of RATIO_TICKS) {
    const d = Math.abs(t[0] / t[1] - ratio);
    if (d < gap) {
      gap = d;
      best = t;
    }
  }
  return best;
}

/** "1.500", the ratio as a number for the dial's readout. */
export const ratioReadout = (u: number) => uToRatio(u).toFixed(3);

/** "0.024", the damping for the dial's readout. */
export const dampReadout = (v: number) => vToDamp(v).toFixed(3);

export type LabelSide = "above" | "below" | "left" | "left-below";

/**
 * Where a point's numeral goes: up and right of it, unless a neighbour
 * close by would collide. The lower of two near points takes its numeral
 * below, and points near the right edge take theirs to the left.
 */
export function labelSide(points: readonly Point[], p: Point): LabelSide {
  const left = p.u > 0.9;
  const crowdedAbove = points.some(
    (q) => q !== p && Math.abs(q.u - p.u) < 0.09 && q.v > p.v && q.v - p.v < 0.1
  );
  if (crowdedAbove) return left ? "left-below" : "below";
  return left ? "left" : "above";
}
