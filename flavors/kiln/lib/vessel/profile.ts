import type { VesselParams } from "./form";

/**
 * One point of the thrown section, in mm: r out from the axis, y up from the
 * shelf. The section runs from the centre of the foot, out and up the
 * outside, over the lip and down the inside to the centre of the floor, so
 * a lathe of it is a pot with a real wall.
 */
export type SectionPoint = {
  r: number;
  y: number;
  /** Outward normal of the section (away from the clay). */
  nr: number;
  ny: number;
  /** Arc length along the section, 0 to 1. */
  s: number;
  /** Signed curvature per mm: above 0 a convex edge, below 0 a recess. */
  bend: number;
  /** How thick the glaze lies here, 0 (it breaks) to 1 (it pools). */
  thick: number;
  /** 1 on the inside of the pot. */
  inner: number;
};

export type Section = {
  points: readonly SectionPoint[];
  /** Index of the first point on the lip. */
  lip: number;
  /** Index of the first point inside. */
  inside: number;
  /** Overall height including the lip, in mm. */
  height: number;
  /** Widest radius, in mm. */
  radius: number;
  rim: number;
  foot: number;
  /** Height of the inside floor above the shelf, in mm. */
  floor: number;
  /** How thick the clay is under the floor, inside the foot ring, in mm. */
  base: number;
  /** What it holds to the brim, in millilitres. */
  capacity: number;
};

type P = { r: number; y: number };

/** Centripetal Catmull-Rom through `pts`, `steps` samples per span. */
function spline(pts: readonly P[], steps: number): P[] {
  const out: P[] = [];
  const at = (i: number) => {
    const first = pts[0] ?? { r: 0, y: 0 };
    const last = pts[pts.length - 1] ?? first;
    if (i < 0) {
      const next = pts[1] ?? first;
      return { r: 2 * first.r - next.r, y: 2 * first.y - next.y };
    }
    if (i >= pts.length) {
      const prev = pts[pts.length - 2] ?? last;
      return { r: 2 * last.r - prev.r, y: 2 * last.y - prev.y };
    }
    return pts[i] ?? first;
  };
  const knot = (a: P, b: P) =>
    Math.max(1e-4, Math.hypot(b.r - a.r, b.y - a.y) ** 0.5);
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = at(i - 1);
    const p1 = at(i);
    const p2 = at(i + 1);
    const p3 = at(i + 2);
    const t1 = knot(p0, p1);
    const t2 = t1 + knot(p1, p2);
    const t3 = t2 + knot(p2, p3);
    for (let k = 0; k < steps; k++) {
      const t = t1 + ((t2 - t1) * k) / steps;
      const lerp = (a: P, b: P, ta: number, tb: number): P => {
        const w = (t - ta) / (tb - ta);
        return { r: a.r + (b.r - a.r) * w, y: a.y + (b.y - a.y) * w };
      };
      const a1 = lerp(p0, p1, 0, t1);
      const a2 = lerp(p1, p2, t1, t2);
      const a3 = lerp(p2, p3, t2, t3);
      const b1 = lerp(a1, a2, 0, t2);
      const b2 = lerp(a2, a3, t1, t3);
      out.push(lerp(b1, b2, t1, t2));
    }
  }
  const end = pts[pts.length - 1];
  if (end) out.push(end);
  return out;
}

/** Resamples a polyline to `n` points evenly spaced along its length. */
function resample(line: readonly P[], n: number): P[] {
  const lengths = [0];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const prev = lengths[i - 1] ?? 0;
    lengths.push(a && b ? prev + Math.hypot(b.r - a.r, b.y - a.y) : prev);
  }
  const total = lengths[lengths.length - 1] ?? 0;
  const out: P[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1);
    while (j < line.length - 1 && (lengths[j] ?? 0) < target) j++;
    const a = line[j - 1] ?? { r: 0, y: 0 };
    const b = line[j] ?? a;
    const la = lengths[j - 1] ?? 0;
    const lb = lengths[j] ?? la;
    const w = lb > la ? (target - la) / (lb - la) : 0;
    out.push({ r: a.r + (b.r - a.r) * w, y: a.y + (b.y - a.y) * w });
  }
  return out;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Outward normal of a polyline at `i` (the clay lies to the left of travel). */
function normalAt(line: readonly P[], i: number): P {
  const a = line[Math.max(0, i - 1)] ?? { r: 0, y: 0 };
  const b = line[Math.min(line.length - 1, i + 1)] ?? a;
  const dr = b.r - a.r;
  const dy = b.y - a.y;
  const len = Math.hypot(dr, dy) || 1;
  return { r: dy / len, y: -dr / len };
}

/**
 * Throws the section for `params`: the outside wall through the family's
 * control points, a rounded lip, the inside offset by the wall thickness
 * down to a floor, and a trimmed foot underneath. `detail` sets the number
 * of points up the outside wall.
 */
export function throwSection(params: VesselParams, detail = 64): Section {
  const { height, radius, wall } = params;
  const controls: P[] = params.controls.map(([r, y]) => ({
    r: r * radius,
    y: y * height,
  }));
  const raw = spline(controls, 24);
  // The spline may overshoot the control polygon: scale it back to the width.
  const widest = Math.max(...raw.map((p) => p.r));
  const scale = widest > 0 ? radius / widest : 1;
  const outside = resample(
    raw.map((p) => ({ r: Math.max(0.5, p.r * scale), y: Math.max(0, p.y) })),
    detail
  );
  const foot = outside[0]?.r ?? radius * 0.5;
  const rimOut = outside[outside.length - 1] ?? { r: radius, y: height };
  const rimNormal = normalAt(outside, outside.length - 1);
  const rimIn = {
    r: Math.max(0.6, rimOut.r - rimNormal.r * wall),
    y: rimOut.y - rimNormal.y * wall,
  };

  // Lip: a half round between the outer and inner rim, bulging along the wall.
  const centre = { r: (rimOut.r + rimIn.r) / 2, y: (rimOut.y + rimIn.y) / 2 };
  const half = Math.hypot(rimOut.r - centre.r, rimOut.y - centre.y);
  const u = {
    r: (rimOut.r - centre.r) / half,
    y: (rimOut.y - centre.y) / half,
  };
  const t = { r: -u.y, y: u.r };
  const lipPoints: P[] = [];
  for (let k = 1; k < 8; k++) {
    const a = (Math.PI * k) / 8;
    lipPoints.push({
      r: centre.r + half * (Math.cos(a) * u.r + Math.sin(a) * t.r),
      y: centre.y + half * (Math.cos(a) * u.y + Math.sin(a) * t.y),
    });
  }

  // Inside: the outside offset inward, top down, until it reaches the floor.
  const floor = Math.min(wall * 1.7 + 2, height * 0.3);
  const insidePoints: P[] = [rimIn];
  for (let i = outside.length - 2; i > 0; i--) {
    const p = outside[i];
    if (!p) continue;
    const n = normalAt(outside, i);
    const q = { r: p.r - n.r * wall, y: p.y - n.y * wall };
    if (q.y <= floor + wall * 0.6) break;
    const last = insidePoints[insidePoints.length - 1];
    if (last && q.y >= last.y) continue;
    insidePoints.push({ r: Math.max(0.6, q.r), y: q.y });
  }
  const lastIn = insidePoints[insidePoints.length - 1] ?? rimIn;
  // A rounded fillet into the floor, then out to the centre.
  const fillet = Math.min(lastIn.y - floor, lastIn.r * 0.5, wall * 2.5);
  insidePoints.push(
    { r: Math.max(0.6, lastIn.r - fillet * 0.3), y: floor + fillet * 0.3 },
    { r: Math.max(0.5, lastIn.r - fillet), y: floor },
    { r: Math.max(0.4, (lastIn.r - fillet) * 0.5), y: floor },
    { r: 0, y: floor }
  );

  // Underneath: a trimmed foot ring with the base lifted a little inside it.
  const lift = Math.min(2.5, floor * 0.4);
  const under: P[] = [
    { r: 0, y: lift },
    { r: foot * 0.45, y: lift },
    { r: foot * 0.8, y: lift },
    { r: foot * 0.9, y: 0 },
  ];

  const line: P[] = [...under, ...outside, ...lipPoints, ...insidePoints];
  const lip = under.length + outside.length;
  const inside = lip + lipPoints.length;

  const lengths = [0];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const prev = lengths[i - 1] ?? 0;
    lengths.push(a && b ? prev + Math.hypot(b.r - a.r, b.y - a.y) : prev);
  }
  const total = lengths[lengths.length - 1] || 1;

  // Signed curvature from the turn between neighbours, smoothed over a few mm.
  const turn = line.map((_, i) => {
    const a = line[Math.max(0, i - 1)];
    const b = line[i];
    const c = line[Math.min(line.length - 1, i + 1)];
    if (!a || !b || !c || a === b || b === c) return 0;
    const t1 = Math.atan2(b.y - a.y, b.r - a.r);
    const t2 = Math.atan2(c.y - b.y, c.r - b.r);
    const d = Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1));
    const span =
      (Math.hypot(b.r - a.r, b.y - a.y) + Math.hypot(c.r - b.r, c.y - b.y)) / 2;
    return span > 0 ? d / span : 0;
  });
  const bend = turn.map((_, i) => {
    let sum = 0;
    let count = 0;
    for (let k = -3; k <= 3; k++) {
      const v = turn[i + k];
      if (v === undefined) continue;
      sum += v;
      count++;
    }
    return count ? sum / count : 0;
  });

  const points: SectionPoint[] = line.map((p, i) => {
    const n = normalAt(line, i);
    const inner = i >= inside ? 1 : 0;
    const k = bend[i] ?? 0;
    // Glaze breaks thin over a convex edge and pools in a recess; inside, it
    // gathers on the floor.
    let thick = 0.5 - clamp(k * 7, -0.45, 0.45);
    if (inner) {
      const low = 1 - clamp((p.y - floor) / Math.max(1, height * 0.35), 0, 1);
      thick += 0.12 + 0.35 * low * low;
    }
    if (i >= lip && i < inside) thick -= 0.25;
    return {
      r: p.r,
      y: p.y,
      nr: n.r,
      ny: n.y,
      s: (lengths[i] ?? 0) / total,
      bend: k,
      thick: clamp(thick, 0, 1),
      inner,
    };
  });

  // Capacity: discs up the inside, floor to rim.
  let capacity = 0;
  for (let i = inside; i < line.length - 1; i++) {
    const a = line[i];
    const b = line[i + 1];
    if (!a || !b) continue;
    const r = (a.r + b.r) / 2;
    capacity += Math.PI * r * r * Math.abs(a.y - b.y);
  }

  return {
    points,
    lip,
    inside,
    height: Math.max(...line.map((p) => p.y)),
    radius: Math.max(...line.map((p) => p.r)),
    rim: rimOut.r,
    foot,
    floor,
    base: floor - lift,
    capacity: capacity / 1000,
  };
}

/** The radius of the outside wall at height `y`, read off the section. */
export function radiusAt(section: Section, y: number): number {
  const { points, lip } = section;
  let best = 0;
  for (let i = 4; i < lip; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const lo = Math.min(a.y, b.y);
    const hi = Math.max(a.y, b.y);
    if (y < lo || y > hi || hi === lo) continue;
    const w = (y - a.y) / (b.y - a.y);
    best = Math.max(best, a.r + (b.r - a.r) * w);
  }
  return best;
}
