import type { Stroke } from "./font";

/** A point on the sign, in x-heights (y up); z is toward the viewer. */
export type Pt = { x: number; y: number; z: number };

export const pt = (x: number, y: number, z = 0): Pt => ({ x, y, z });

export const dist = (a: Pt, b: Pt) =>
  Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);

/** Degrees of arc between two samples on a curve. */
const ARC_STEP = 8;

/**
 * A stroke as points, and how many of its turns are curves (made over the
 * ribbon burner) and how many sharp corners (on the crossfire). An arc that
 * does not start where the pen is begins with a straight run to it.
 */
export function sample(
  stroke: Stroke,
  dx: number,
  dy: number
): { points: Pt[]; curves: number; corners: number } {
  const points: Pt[] = [];
  let curves = 0;
  let corners = 0;
  const push = (x: number, y: number) => {
    const last = points[points.length - 1];
    const p = pt(x + dx, y + dy);
    if (last && dist(last, p) < 1e-4) return;
    points.push(p);
  };
  for (const seg of stroke) {
    if (seg[0] === "A") {
      const [, cx, cy, r, a0, a1] = seg;
      const span = a1 - a0;
      const steps = Math.max(2, Math.ceil(Math.abs(span) / ARC_STEP));
      for (let i = 0; i <= steps; i++) {
        const a = ((a0 + (span * i) / steps) * Math.PI) / 180;
        push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      }
      curves++;
    } else {
      if (seg[0] === "L" && points.length > 1) corners++;
      push(seg[1], seg[2]);
    }
  }
  return { points, curves, corners };
}

/** Turns sharper than this (degrees) are rounded as glass must be. */
const SHARP = 14;

/**
 * Rounds every sharp corner with a radius of `r` (less where the runs on
 * either side are short): glass softened in a flame bends round, never to a
 * point. Each corner becomes a short quadratic arc, sampled finely enough
 * for the tube. Curves already sampled finely are left as they are.
 */
export function roundCorners(points: readonly Pt[], r: number): Pt[] {
  if (points.length < 3) return points.map((p) => ({ ...p }));
  const first = points[0];
  if (!first) return [];
  const out: Pt[] = [{ ...first }];
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const p = points[i];
    const b = points[i + 1];
    if (!a || !p || !b) continue;
    const la = dist(a, p);
    const lb = dist(p, b);
    if (la < 1e-6 || lb < 1e-6) continue;
    const ux = (p.x - a.x) / la;
    const uy = (p.y - a.y) / la;
    const uz = (p.z - a.z) / la;
    const vx = (b.x - p.x) / lb;
    const vy = (b.y - p.y) / lb;
    const vz = (b.z - p.z) / lb;
    const cos = Math.max(-1, Math.min(1, ux * vx + uy * vy + uz * vz));
    const turn = Math.acos(cos);
    if ((turn * 180) / Math.PI < SHARP) {
      out.push({ ...p });
      continue;
    }
    const cut = Math.min(r * Math.tan(turn / 2), la * 0.45, lb * 0.45);
    const s = pt(p.x - ux * cut, p.y - uy * cut, p.z - uz * cut);
    const e = pt(p.x + vx * cut, p.y + vy * cut, p.z + vz * cut);
    const steps = Math.max(3, Math.ceil(turn / 0.2));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      const m = 1 - t;
      out.push(
        pt(
          m * m * s.x + 2 * m * t * p.x + t * t * e.x,
          m * m * s.y + 2 * m * t * p.y + t * t * e.y,
          m * m * s.z + 2 * m * t * p.z + t * t * e.z
        )
      );
    }
  }
  const last = points[points.length - 1];
  if (last) out.push({ ...last });
  return out;
}

/** How many turns in a run are sharper than a curve: crossfire bends. */
export function sharpTurns(points: readonly Pt[]): number {
  let count = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1];
    const p = points[i];
    const b = points[i + 1];
    if (!a || !p || !b) continue;
    const la = dist(a, p);
    const lb = dist(p, b);
    if (la < 1e-6 || lb < 1e-6) continue;
    const cos =
      ((p.x - a.x) * (b.x - p.x) +
        (p.y - a.y) * (b.y - p.y) +
        (p.z - a.z) * (b.z - p.z)) /
      (la * lb);
    if ((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI >= SHARP)
      count++;
  }
  return count;
}

/** Splits long straight runs so no step is longer than `step`. */
export function densify(points: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (!p) continue;
    const prev = out[out.length - 1];
    if (prev) {
      const d = dist(prev, p);
      if (d < 1e-6) continue;
      const n = Math.ceil(d / step);
      for (let k = 1; k < n; k++) {
        const t = k / n;
        out.push(
          pt(
            prev.x + (p.x - prev.x) * t,
            prev.y + (p.y - prev.y) * t,
            prev.z + (p.z - prev.z) * t
          )
        );
      }
    }
    out.push({ ...p });
  }
  return out;
}

export function lengthOf(points: readonly Pt[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += dist(a, b);
  }
  return total;
}
