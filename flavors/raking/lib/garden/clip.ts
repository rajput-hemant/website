type Pt = [number, number];

/** A window on the drawing: x0..x1 across, y0..y1 down, in drawing units. */
export type Window = { x0: number; y0: number; x1: number; y1: number };

/**
 * The plate's own picture with room to spare: wide enough that a cut edge,
 * a stroke or the softest blur laid on it (a few units at most) never shows.
 */
export function windowOf(width: number, height: number, margin = 48): Window {
  return { x0: -margin, y0: -margin, x1: width + margin, y1: height + margin };
}

const within = (w: Window, [x, y]: Pt) =>
  x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1;

/**
 * Liang-Barsky: the part of the segment a..b inside the window, as the
 * fractions along it where it enters and leaves, or null if none of it is.
 */
function span(w: Window, a: Pt, b: Pt): [number, number] | null {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  let t0 = 0;
  let t1 = 1;
  const edges: [number, number][] = [
    [-dx, a[0] - w.x0],
    [dx, w.x1 - a[0]],
    [-dy, a[1] - w.y0],
    [dy, w.y1 - a[1]],
  ];
  for (const [p, q] of edges) {
    if (p === 0) {
      if (q < 0) return null;
      continue;
    }
    const t = q / p;
    if (p < 0) {
      if (t > t1) return null;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return null;
      if (t < t1) t1 = t;
    }
  }
  return [t0, t1];
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];

/**
 * An open line cut to the window: the runs of it that lie inside, each cut
 * where it crosses the edge, so what shows is drawn exactly as before and
 * nothing off the picture is sent. A closed line is passed with its first
 * point repeated at the end.
 */
export function clipLine(points: readonly Pt[], w: Window): Pt[][] {
  if (points.every((p) => within(w, p))) return [[...points]];
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const s = span(w, a, b);
    if (!s) {
      if (run.length >= 2) runs.push(run);
      run = [];
      continue;
    }
    const start = s[0] > 0 ? lerp(a, b, s[0]) : a;
    const end = s[1] < 1 ? lerp(a, b, s[1]) : b;
    if (run.length === 0 || s[0] > 0) {
      if (run.length >= 2) runs.push(run);
      run = [start];
    }
    run.push(end);
    if (s[1] < 1) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length >= 2) runs.push(run);
  return runs;
}

/**
 * Sutherland-Hodgman: a filled outline cut to the window. The window is
 * convex, so the part of the fill inside it is unchanged; the new edges
 * run along the window's border, off the picture.
 */
export function clipPolygon(points: readonly Pt[], w: Window): Pt[] {
  if (points.every((p) => within(w, p))) return [...points];
  const sides: ((p: Pt) => number)[] = [
    (p) => p[0] - w.x0,
    (p) => w.x1 - p[0],
    (p) => p[1] - w.y0,
    (p) => w.y1 - p[1],
  ];
  let poly: Pt[] = [...points];
  for (const side of sides) {
    const next: Pt[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      if (!a || !b) continue;
      const da = side(a);
      const db = side(b);
      if (da >= 0) next.push(a);
      if (da >= 0 !== db >= 0) next.push(lerp(a, b, da / (da - db)));
    }
    poly = next;
    if (poly.length === 0) break;
  }
  return poly.length >= 3 ? poly : [];
}
