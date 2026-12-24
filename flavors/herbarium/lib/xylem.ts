/**
 * The xylarium disc on the field record (/work): the career cut across like
 * a stem, as a wood collection keeps a slice of every tree. One growth ring
 * a month from the first station's first month (the pith) to this month
 * (the bark), each ring as wide as the stations working that month (a busy
 * season grows a wide ring, as a wet year does), the January rings drawn
 * dark as a tree's year lines. Every station keeps one wedge of the disc,
 * oldest first clockwise from the top, and its own rings in that wedge are
 * the wood it laid down: from the ring it began to the ring it closed.
 * Nothing here is typed in: every ring is a month between two real dates.
 */

export type XylemStation = {
  id: string;
  company: string;
  title: string;
  /** First month worked, as a month count (year times 12 plus month). */
  start: number;
  /** The month it closed (the role's end date), or null while it runs. */
  end: number | null;
};

export type XylemRing = {
  month: number;
  /** Stations working that month. */
  count: number;
  /** Inner and outer radius, 0 (the pith's middle) to 1 (under the bark). */
  inner: number;
  outer: number;
  /** A January: a year line. */
  annual: boolean;
};

export type XylemWedge = {
  id: string;
  /** Station number, oldest 1. */
  n: number;
  company: string;
  title: string;
  /** Middle of the wedge in degrees clockwise from the top, and its half width. */
  angle: number;
  half: number;
  /** The radii of the wood it laid down. */
  inner: number;
  outer: number;
  /** Rings (months) it grew. */
  rings: number;
  /** The most other stations growing in any one of its months. */
  beside: number;
  /** Still growing: its wood runs out to the bark. */
  open: boolean;
  first: number;
  last: number;
};

export type Xylem = {
  first: number;
  now: number;
  pith: number;
  rings: XylemRing[];
  wedges: XylemWedge[];
};

/** The pith's radius, as a share of the disc. */
export const PITH = 0.07;

/** The last month a station worked: the month before it closed, or this month while it runs. */
export function lastMonth(station: XylemStation, now: number): number {
  if (station.end === null) return Math.max(station.start, now);
  return Math.max(station.start, Math.min(now, station.end - 1));
}

/** Whether a station was working in `month`. */
export const working = (station: XylemStation, month: number, now: number) =>
  month >= station.start && month <= lastMonth(station, now);

/**
 * The disc of `stations` (any order; the wedges go oldest first) as it
 * stands in month `now`. No stations, an empty disc: no rings, no wedges.
 */
export function xylem(stations: readonly XylemStation[], now: number): Xylem {
  const valid = stations.filter((s) => Number.isFinite(s.start));
  if (valid.length === 0) {
    return { first: now, now, pith: PITH, rings: [], wedges: [] };
  }
  const first = Math.min(now, ...valid.map((s) => s.start));
  const months = Math.max(1, now - first + 1);
  const counts = Array.from(
    { length: months },
    (_, k) => valid.filter((s) => working(s, first + k, now)).length
  );
  // A ring is one part wide, and one more for every station that month.
  const total = counts.reduce((sum, c) => sum + 1 + c, 0);
  let at = 0;
  const rings: XylemRing[] = counts.map((count, k) => {
    const inner = PITH + ((1 - PITH) * at) / total;
    at += 1 + count;
    const outer = PITH + ((1 - PITH) * at) / total;
    const month = first + k;
    return { month, count, inner, outer, annual: month % 12 === 0 };
  });
  const ordered = valid
    .map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.start - b.s.start || a.i - b.i)
    .map(({ s }) => s);
  const step = 360 / ordered.length;
  const wedges = ordered.map((s, i): XylemWedge => {
    const last = lastMonth(s, now);
    const from = rings[Math.max(0, s.start - first)];
    const to = rings[Math.min(rings.length - 1, last - first)];
    let beside = 0;
    for (let m = s.start; m <= last; m++) {
      const c = counts[m - first] ?? 0;
      beside = Math.max(beside, c - 1);
    }
    return {
      id: s.id,
      n: i + 1,
      company: s.company,
      title: s.title,
      angle: i * step,
      half: step / 2,
      inner: from?.inner ?? PITH,
      outer: to?.outer ?? 1,
      rings: last - s.start + 1,
      beside,
      open: s.end === null,
      first: s.start,
      last,
    };
  });
  return { first, now, pith: PITH, rings, wedges };
}

/** The turn (degrees) that brings wedge `index` under the reading needle, nearest to `from`. */
export function turnTo(angle: number, from: number): number {
  const target = -angle;
  const k = Math.round((from - target) / 360);
  return target + 360 * k;
}

/** The wedge under the needle at turn `turn` (degrees), of `count` equal wedges. */
export function wedgeAt(turn: number, count: number): number {
  if (count <= 0) return 0;
  const step = 360 / count;
  const facing = (((-turn % 360) + 360) % 360) / step;
  return Math.round(facing) % count;
}

/**
 * A point on a ring of radius `r` (0..1) at `deg` clockwise from the top,
 * in the disc's own units (radius 1), waved a little as wood grows: the
 * same wave for every ring, so rings never cross.
 */
export function ringPoint(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const wave = 1 + 0.018 * Math.sin(3 * a + 0.7) + 0.01 * Math.sin(7 * a + 2.1);
  const rr = r * wave;
  return [rr * Math.sin(a), -rr * Math.cos(a)];
}

const f = (n: number) => Math.round(n * 100) / 100;

/** An SVG path of a whole ring at radius `r`, scaled to `size` units. */
export function ringPath(r: number, size: number, steps = 72): string {
  let d = "";
  for (let i = 0; i < steps; i++) {
    const [x, y] = ringPoint(r, (360 * i) / steps);
    d += `${i === 0 ? "M" : "L"}${f(x * size)} ${f(y * size)}`;
  }
  return `${d}Z`;
}

/** An SVG path of the part of the disc between radii `inner` and `outer`, from `a0` to `a1` degrees. */
export function wedgePath(
  inner: number,
  outer: number,
  a0: number,
  a1: number,
  size: number
): string {
  const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 4));
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const [x, y] = ringPoint(outer, a0 + ((a1 - a0) * i) / steps);
    pts.push(`${f(x * size)} ${f(y * size)}`);
  }
  for (let i = steps; i >= 0; i--) {
    const [x, y] = ringPoint(inner, a0 + ((a1 - a0) * i) / steps);
    pts.push(`${f(x * size)} ${f(y * size)}`);
  }
  return `M${pts.join("L")}Z`;
}
