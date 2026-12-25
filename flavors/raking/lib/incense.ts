/**
 * The incense clock on Now (kodokei), as plain numbers: a trail of incense
 * laid in a meander through a box of pressed ash, burning from the diary's
 * first entry to the page's own date. A place on the trail is a date and
 * nothing else; every diary entry stands as a tag where its date falls.
 * Nothing here touches the page.
 */

export type Point = { x: number; y: number };

/** The trail, sampled densely, with the distance run at each sample. */
export type Trail = {
  points: Point[];
  /** Distance along the trail at each point, from 0 to `length`. */
  run: number[];
  length: number;
  /** The same samples as one SVG path, so a dash drawn on it matches `run`. */
  d: string;
};

/** The ash box's drawing size: wide, and tall for a narrow screen. */
export const ASH_W = 640;
export const ASH_H = 260;
export const ASH_TALL_H = 560;
/** Room above the first run for its tags and their years. */
export const ASH_TOP = 66;

/**
 * A meander of `rows` straight runs across the box, each turned into the
 * next by a half circle at alternate ends, as a kodokei's trail doubles
 * back and forth. Starts at the top left, `top` down, and ends `margin`
 * above the foot.
 */
export function meander(
  rows = 4,
  w = ASH_W,
  h = ASH_H,
  margin = 40,
  top = margin
): Trail {
  const n = Math.max(1, Math.floor(rows));
  const pitch = n > 1 ? (h - top - margin) / (n - 1) : 0;
  const r = pitch / 2;
  const left = margin + r;
  const right = w - margin - r;
  const points: Point[] = [];
  const push = (x: number, y: number) => points.push({ x, y });
  for (let row = 0; row < n; row++) {
    const y = top + row * pitch;
    const ltr = row % 2 === 0;
    const from = ltr ? left : right;
    const to = ltr ? right : left;
    const steps = Math.max(1, Math.ceil(Math.abs(to - from) / 8));
    for (let i = row === 0 ? 0 : 1; i <= steps; i++)
      push(from + ((to - from) * i) / steps, y);
    if (row < n - 1) {
      // A half circle round to the next row, bulging outward.
      const cy = y + r;
      for (let k = 1; k < 24; k++) {
        const a = -Math.PI / 2 + (Math.PI * k) / 24;
        push(
          ltr ? to + Math.cos(a) * r : to - Math.cos(a) * r,
          cy + Math.sin(a) * r
        );
      }
    }
  }
  const run: number[] = [];
  let total = 0;
  points.forEach((p, i) => {
    const prev = points[i - 1];
    if (prev) total += Math.hypot(p.x - prev.x, p.y - prev.y);
    run.push(total);
  });
  const d = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join("");
  return { points, run, length: total, d };
}

/** The point a share `t` (0 to 1) of the way along the trail. */
export function pointAt(trail: Trail, t: number): Point {
  const { points, run, length } = trail;
  const first = points[0] ?? { x: 0, y: 0 };
  if (points.length < 2 || !(length > 0)) return first;
  const want = Math.max(0, Math.min(1, t)) * length;
  let lo = 0;
  let hi = run.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((run[mid] ?? 0) < want) lo = mid;
    else hi = mid;
  }
  const a = points[lo] ?? first;
  const b = points[hi] ?? a;
  const ra = run[lo] ?? 0;
  const rb = run[hi] ?? ra;
  const f = rb > ra ? (want - ra) / (rb - ra) : 0;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
}

/** The share along the trail nearest a point, projected onto its segments. */
export function nearestShare(trail: Trail, x: number, y: number): number {
  const { points, run, length } = trail;
  if (points.length < 2 || !(length > 0)) return 0;
  let best = Infinity;
  let at = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len2 = vx * vx + vy * vy;
    const f =
      len2 > 0
        ? Math.max(0, Math.min(1, ((x - a.x) * vx + (y - a.y) * vy) / len2))
        : 0;
    const px = a.x + vx * f;
    const py = a.y + vy * f;
    const dist = (x - px) ** 2 + (y - py) ** 2;
    if (dist < best) {
      best = dist;
      const ra = run[i - 1] ?? 0;
      at = ra + ((run[i] ?? ra) - ra) * f;
    }
  }
  return at / length;
}

/** Whole days since 1970 for a `YYYY-MM-DD` date, read by hand. */
export function dayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return 0;
  return Math.floor(
    Date.UTC(y ?? 1970, (m ?? 1) - 1, Number.isFinite(d) ? (d ?? 1) : 1) /
      86_400_000
  );
}

/**
 * Where each date falls on the trail, from `from` (the first entry) to
 * `to` (the page's date): a share from 0 to 1. With a span of a day or
 * less every entry sits at the end.
 */
export function sharesOf(
  dates: readonly string[],
  from: string,
  to: string
): number[] {
  const a = dayOf(from);
  const span = dayOf(to) - a;
  return dates.map((date) =>
    span > 0 ? Math.max(0, Math.min(1, (dayOf(date) - a) / span)) : 1
  );
}

/**
 * The stop the ember has last burnt past at `t`: the last of `stops`
 * (ascending shares) at or before it, later stops winning a tie, so the
 * end of the trail reads as the last stop. 0 before the first.
 */
export function stopAt(stops: readonly number[], t: number): number {
  let found = 0;
  stops.forEach((s, i) => {
    if (s <= t + 1e-6) found = i;
  });
  return found;
}

/**
 * The stop whose tag foot is within `reach` screen pixels of a press at
 * (x, y) in the drawing's units, the nearest first (a later stop on a tie),
 * or undefined. `sx` and `sy` are screen pixels per drawing unit. The trail
 * doubles back, so the trail's nearest point under a tag can belong to an
 * earlier stretch; the tag is what was pressed.
 */
export function footAt(
  trail: Trail,
  stops: readonly number[],
  x: number,
  y: number,
  sx: number,
  sy: number,
  reach = 14
): number | undefined {
  let best = reach;
  let found: number | undefined;
  for (const share of stops) {
    const p = pointAt(trail, share);
    const d = Math.hypot((p.x - x) * sx, (p.y - y) * sy);
    if (d <= best) {
      best = d;
      found = share;
    }
  }
  return found;
}
