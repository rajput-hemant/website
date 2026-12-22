import { hull } from "./drawing";
import {
  BAND,
  ellipseDistance,
  fieldDistance,
  PITCH,
  ringCrests,
  type Footprint,
} from "./field";
import type { Placed } from "./layout";
import type { Stone } from "./stones";
import { surfacePoint } from "./surface";

/**
 * The garden as a handscroll's band: seen from straight above, the gravel
 * raked in long rows that run the length of the scroll and part round
 * each stone in rings. Drawn in the band's own pixels (`width` by
 * `height`), so it lines up with the panels below it at any length.
 */
export type BandStone = {
  /** The stone's place in the catalogue. */
  index: number;
  /** Plan silhouette and its sunlit top, closed paths. */
  outline: string;
  top: string;
  /** Height in band pixels, for the length of its shadow. */
  rise: number;
  /** Centre, band pixels. */
  x: number;
  y: number;
  /** Widest half-axis, band pixels. */
  r: number;
};

export type Band = {
  width: number;
  height: number;
  /** Pixels per metre of gravel. */
  scale: number;
  rows: string[];
  rings: string[];
  stones: BandStone[];
};

/** The band shows this much gravel from its top edge to its foot. */
export const BAND_DEPTH_M = 1.3;

export type BandPlacement = {
  stone: Stone;
  /** Centre along the band, 0..1. */
  along: number;
  /** Centre across the band, 0 (top) to 1 (foot). */
  across?: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

function pathOf(points: readonly (readonly [number, number])[]): string {
  if (points.length === 0) return "";
  let d = "";
  points.forEach(([x, y], i) => {
    d += `${i === 0 ? "M" : "L"}${r1(x)} ${r1(y)}`;
  });
  return `${d}Z`;
}

/** Where a ray from a footprint's centre meets the given distance from its edge. */
function rayToLevel(s: Footprint, ux: number, uz: number, level: number) {
  let lo = 0;
  let hi = Math.max(s.rx, s.rz) + level + 0.2;
  for (let k = 0; k < 24; k++) {
    const mid = (lo + hi) / 2;
    if (ellipseDistance(s, s.x + ux * mid, s.z + uz * mid) < level) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** The stone seen from above: its outline and the part the sun tops. */
function plan(stone: Placed, scale: number) {
  const out: [number, number, number] = [0, 0, 0];
  const all: [number, number][] = [];
  const upper: [number, number][] = [];
  for (let i = 0; i <= 8; i++) {
    const dy = i / 8;
    const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
    for (let k = 0; k < 40; k++) {
      const a = (k / 40) * Math.PI * 2;
      surfacePoint(stone, Math.cos(a) * ring, dy, Math.sin(a) * ring, out);
      const p: [number, number] = [out[0] * scale, out[2] * scale];
      all.push(p);
      if (dy >= 0.55) upper.push(p);
    }
  }
  return { outline: pathOf(hull(all)), top: pathOf(hull(upper)) };
}

/**
 * Draws the band: `width` by `height` pixels, with each placed stone at its
 * share of the length. Deterministic, pure, and safe to run on the server.
 */
export function drawBand(
  width: number,
  height: number,
  placements: readonly BandPlacement[]
): Band {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const scale = h / BAND_DEPTH_M;
  const placed: Placed[] = placements.map(({ stone, along, across }) => ({
    ...stone,
    x: (Math.min(1, Math.max(0, along)) * w) / scale,
    z: ((across ?? 0.5) * h) / scale,
    group: 0,
  }));

  const rows: string[] = [];
  const length = w / scale;
  const step = 0.02;
  for (let k = 1; k * PITCH < BAND_DEPTH_M; k++) {
    const z = k * PITCH;
    const y = r1(z * scale);
    let d = "";
    let open: number | null = null;
    for (let x = 0; x <= length + step; x += step) {
      const end = x > length;
      const inside = !end && fieldDistance(placed, x, z) < BAND;
      if (!inside && !end && open === null) open = x;
      if ((inside || end) && open !== null) {
        d += `M${r1(open * scale)} ${y}H${r1(Math.min(x, length) * scale)}`;
        open = null;
      }
    }
    if (d) rows.push(d);
  }

  const rings: string[] = [];
  for (const s of placed) {
    for (const level of ringCrests()) {
      const pts: [number, number][] = [];
      for (let k = 0; k < 120; k++) {
        const a = (k / 120) * Math.PI * 2;
        const ux = Math.cos(a);
        const uz = Math.sin(a);
        const t = rayToLevel(s, ux, uz, level);
        pts.push([(s.x + ux * t) * scale, (s.z + uz * t) * scale]);
      }
      rings.push(pathOf(pts));
    }
  }

  const stones = placed.map((s) => ({
    index: s.index,
    ...plan(s, scale),
    rise: r1(s.height * scale),
    x: r1(s.x * scale),
    y: r1(s.z * scale),
    r: r1(Math.max(s.rx, s.rz) * scale),
  }));

  return { width: w, height: h, scale, rows, rings, stones };
}
