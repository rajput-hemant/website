import type { Prescription } from "./optics";

/**
 * A paraxial ray trace through the prescription: each role is a thin
 * converging lens at the middle of its dates, as strong as the role was
 * long. One constant scales every power so that, with nothing disturbed, a
 * ray entering parallel at the rim comes to focus today. The reader may
 * tilt the incoming light (the field) and decentre any element; the rays
 * are traced again through the same lenses. No DOM, so it is tested alone.
 */

export type TraceLens = {
  /** Months from the path's origin to the lens. */
  x: number;
  /** Relative power: the role's length in months. */
  weight: number;
};

export type Ray = {
  /** Entry height, in aperture units (-1 to 1). */
  height: number;
  /** [x, y] points: the entry, one per lens, and the end of the path. */
  points: [number, number][];
};

/** The lenses of a prescription, in order along the path. */
export function lensesOf(path: Prescription): TraceLens[] {
  return path.elements
    .map((element) => ({
      x: element.start + element.months / 2,
      weight: element.months,
    }))
    .sort((a, b) => a.x - b.x);
}

/** Height and slope of one ray at the end of the path, for power scale `k`. */
function traceOne(
  lenses: readonly TraceLens[],
  span: number,
  k: number,
  height: number,
  slope: number,
  decentre: readonly number[],
  out?: [number, number][]
): number {
  let x = 0;
  let y = height;
  let u = slope;
  out?.push([0, y]);
  lenses.forEach((lens, i) => {
    y += u * (lens.x - x);
    x = lens.x;
    u -= k * lens.weight * (y - (decentre[i] ?? 0));
    out?.push([x, y]);
  });
  y += u * (span - x);
  out?.push([span, y]);
  return y;
}

/**
 * The power scale that brings a parallel rim ray to the axis exactly at the
 * end of the path, found by bisection on the first crossing. 0 if there is
 * nothing to focus.
 */
export function focusScale(lenses: readonly TraceLens[], span: number): number {
  const total = lenses.reduce((sum, lens) => sum + lens.weight, 0);
  if (lenses.length === 0 || total <= 0 || span <= 0) return 0;
  const end = (k: number) => traceOne(lenses, span, k, 1, 0, []);
  let lo = 0;
  let hi = 1 / (total * span);
  for (let i = 0; i < 60 && end(hi) > 0; i++) hi *= 2;
  if (end(hi) > 0) return 0;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (end(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

export const RAY_HEIGHTS = [-1, -0.5, 0.5, 1];

/** Every ray through the path, for an incoming slope and the elements' decentres. */
export function traceRays(
  lenses: readonly TraceLens[],
  span: number,
  k: number,
  slope: number,
  decentre: readonly number[],
  heights: readonly number[] = RAY_HEIGHTS
): Ray[] {
  return heights.map((height) => {
    const points: [number, number][] = [];
    traceOne(lenses, span, k, height, slope, decentre, points);
    return { height, points };
  });
}

/**
 * Where the rim rays meet: [x, y], the x in months from the origin and the
 * y in aperture units off the axis, extrapolated past the path if they have
 * not met by its end. Null if they leave parallel.
 *
 * The trace is linear, so tilting the light or decentring an element moves
 * every ray alike: the focus stays at the same distance and moves off the
 * axis instead. The y is what the reader's hand changes.
 */
export function focusPoint(rays: readonly Ray[]): [number, number] | null {
  const top = rays[rays.length - 1]?.points;
  const bottom = rays[0]?.points;
  if (!top || !bottom || top.length < 2 || bottom.length < 2) return null;
  const n = top.length - 1;
  const [x1, a1] = top[n - 1] ?? [0, 0];
  const [x2, a2] = top[n] ?? [0, 0];
  const b1 = bottom[n - 1]?.[1] ?? 0;
  const b2 = bottom[n]?.[1] ?? 0;
  const d1 = a1 - b1;
  const d2 = a2 - b2;
  if (Math.abs(d2 - d1) < 1e-9) return null;
  const t = d1 / (d1 - d2);
  return [x1 + (x2 - x1) * t, a1 + (a2 - a1) * t];
}

/** The x of the focus alone (see `focusPoint`). */
export function focusAt(rays: readonly Ray[]): number | null {
  return focusPoint(rays)?.[0] ?? null;
}
