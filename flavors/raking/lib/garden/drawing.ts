import {
  BAND,
  COLLAR,
  ellipseDistance,
  fieldDistance,
  PITCH,
  ringCrests,
  smoothstep,
} from "./field";
import { groundAt, project, type Frame, type Vec3 } from "./frame";
import type { Placed } from "./layout";
import type { GardenModel } from "./model";
import { surfacePoint } from "./surface";

/** The poster's viewBox is this wide; its height follows the plate's aspect. */
export const DRAWING_WIDTH = 1000;

export type Stroke = { d: string; opacity: number };

export type StoneShape = {
  index: number;
  /** The silhouette, a closed path. */
  outline: string;
  /** The contact shadow on the gravel round its foot. */
  foot: string;
};

export type Label = {
  index: number;
  /** Where the figure sits, 0..1 across and down the plate. */
  u: number;
  v: number;
};

export type Drawing = {
  width: number;
  height: number;
  /** Straight crests, parallel to the veranda. */
  rows: Stroke[];
  /** Crests that ring the groups. */
  rings: Stroke[];
  stones: StoneShape[];
  /** The stone this page is about, ringed in the accent; null for none. */
  focus: string | null;
  labels: Label[];
  /** The horizon's height on the plate, 0..1 down. */
  horizon: number;
};

const r1 = (n: number) => Math.round(n * 10) / 10;

const fogOf = (frame: Frame, depth: number) =>
  1 - smoothstep(frame.fogNear, frame.fogFar, depth);

type Pt = [number, number];

function screen(frame: Frame, width: number, height: number, p: Vec3): Pt {
  const s = project(frame, p);
  return [s.x * width, s.y * height];
}

function pathOf(points: readonly Pt[], close = false): string {
  let d = "";
  points.forEach(([x, y], i) => {
    d += `${i === 0 ? "M" : "L"}${r1(x)} ${r1(y)}`;
  });
  return close ? `${d}Z` : d;
}

/** Ramer-Douglas-Peucker, in place of thousands of marching-square steps. */
export function simplify(points: readonly Pt[], tolerance: number): Pt[] {
  if (points.length < 3) return [...points];
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const span = stack.pop();
    if (!span) break;
    const [a, b] = span;
    const pa = points[a];
    const pb = points[b];
    if (!pa || !pb) continue;
    const dx = pb[0] - pa[0];
    const dy = pb[1] - pa[1];
    const len = Math.hypot(dx, dy) || 1;
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const p = points[i];
      if (!p) continue;
      const dist = Math.abs((p[0] - pa[0]) * dy - (p[1] - pa[1]) * dx) / len;
      if (dist > worst) {
        worst = dist;
        at = i;
      }
    }
    if (worst > tolerance && at > 0) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i] === 1);
}

/** Andrew's monotone chain. */
export function hull(points: readonly Pt[]): Pt[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const turn = (o: Pt, a: Pt, b: Pt) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: Pt[] = [];
  for (const p of sorted) {
    while (lower.length >= 2) {
      const a = lower[lower.length - 2];
      const b = lower[lower.length - 1];
      if (!a || !b || turn(a, b, p) > 0) break;
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Pt[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    if (!p) continue;
    while (upper.length >= 2) {
      const a = upper[upper.length - 2];
      const b = upper[upper.length - 1];
      if (!a || !b || turn(a, b, p) > 0) break;
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** The straight rows: one crest every pitch, broken where the rings begin. */
function rows(model: GardenModel, width: number, height: number): Stroke[] {
  const { frame, stones } = model;
  const out: Stroke[] = [];
  const left: [number, number] = [0, 0];
  const right: [number, number] = [0, 0];
  let lastY = Number.POSITIVE_INFINITY;
  const nearZ = groundAt(frame, 0.5, 1.02, [0, 0])?.[1] ?? 3;
  const kNear = Math.ceil(nearZ / PITCH);
  for (let k = kNear; k > kNear - 400; k--) {
    const z = k * PITCH;
    const mid = project(frame, [0, 0, z]);
    const y = mid.y * height;
    if (mid.y < 0 || mid.depth > frame.fogFar) break;
    // Far rows crowd together; keep one in every few, as the eye does.
    if (lastY - y < 3.2) continue;
    lastY = y;
    const a = groundAt(frame, -0.02, mid.y, left);
    const b = groundAt(frame, 1.02, mid.y, right);
    if (!a || !b) continue;
    const x0 = a[0];
    const x1 = b[0];
    const step = 0.012;
    let d = "";
    let open: number | null = null;
    for (let x = x0; x <= x1 + step; x += step) {
      const inside = fieldDistance(stones, x, z) < BAND;
      if (!inside && open === null) open = x;
      if ((inside || x > x1) && open !== null) {
        const p0 = screen(frame, width, height, [open, 0, z]);
        const p1 = screen(frame, width, height, [Math.min(x, x1), 0, z]);
        d += `M${r1(p0[0])} ${r1(p0[1])}H${r1(p1[0])}`;
        open = null;
      }
    }
    if (d)
      out.push({ d, opacity: Math.round(fogOf(frame, mid.depth) * 100) / 100 });
  }
  return out;
}

/**
 * Marching squares over the blended field, one pass per ring crest, the
 * segments chained into polylines through the grid edges they share.
 */
function rings(model: GardenModel, width: number, height: number): Stroke[] {
  const { frame, stones } = model;
  if (stones.length === 0) return [];
  const pad = BAND + 0.08;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const s of stones) {
    const r = Math.max(s.rx, s.rz) + pad;
    minX = Math.min(minX, s.x - r);
    maxX = Math.max(maxX, s.x + r);
    minZ = Math.min(minZ, s.z - r);
    maxZ = Math.max(maxZ, s.z + r);
  }
  const cell = 0.014;
  const nx = Math.ceil((maxX - minX) / cell) + 1;
  const nz = Math.ceil((maxZ - minZ) / cell) + 1;
  const field = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      field[j * nx + i] = fieldDistance(
        stones,
        minX + i * cell,
        minZ + j * cell
      );
    }
  }
  const at = (i: number, j: number) => field[j * nx + i] ?? 0;

  const out: Stroke[] = [];
  for (const level of ringCrests()) {
    // Edge ids: horizontal edges first, then vertical.
    const hId = (i: number, j: number) => j * nx + i;
    const vId = (i: number, j: number) => nx * nz + j * nx + i;
    const point = new Map<number, Pt>();
    const links = new Map<number, number[]>();
    const edgePoint = (
      id: number,
      i0: number,
      j0: number,
      i1: number,
      j1: number
    ) => {
      if (point.has(id)) return id;
      const a = at(i0, j0) - level;
      const b = at(i1, j1) - level;
      const t = a / (a - b);
      point.set(id, [
        minX + (i0 + (i1 - i0) * t) * cell,
        minZ + (j0 + (j1 - j0) * t) * cell,
      ]);
      return id;
    };
    const link = (a: number, b: number) => {
      const la = links.get(a);
      if (la) la.push(b);
      else links.set(a, [b]);
      const lb = links.get(b);
      if (lb) lb.push(a);
      else links.set(b, [a]);
    };
    for (let j = 0; j < nz - 1; j++) {
      for (let i = 0; i < nx - 1; i++) {
        const c0 = at(i, j) > level ? 1 : 0;
        const c1 = at(i + 1, j) > level ? 2 : 0;
        const c2 = at(i + 1, j + 1) > level ? 4 : 0;
        const c3 = at(i, j + 1) > level ? 8 : 0;
        const code = c0 | c1 | c2 | c3;
        if (code === 0 || code === 15) continue;
        const top = () => edgePoint(hId(i, j), i, j, i + 1, j);
        const rightE = () => edgePoint(vId(i + 1, j), i + 1, j, i + 1, j + 1);
        const bottom = () => edgePoint(hId(i, j + 1), i, j + 1, i + 1, j + 1);
        const leftE = () => edgePoint(vId(i, j), i, j, i, j + 1);
        switch (code) {
          case 1:
          case 14:
            link(leftE(), top());
            break;
          case 2:
          case 13:
            link(top(), rightE());
            break;
          case 3:
          case 12:
            link(leftE(), rightE());
            break;
          case 4:
          case 11:
            link(rightE(), bottom());
            break;
          case 6:
          case 9:
            link(top(), bottom());
            break;
          case 7:
          case 8:
            link(leftE(), bottom());
            break;
          case 5:
          case 10: {
            const centre =
              (at(i, j) + at(i + 1, j) + at(i + 1, j + 1) + at(i, j + 1)) / 4 >
              level;
            if ((code === 5) === centre) {
              link(leftE(), bottom());
              link(top(), rightE());
            } else {
              link(leftE(), top());
              link(rightE(), bottom());
            }
            break;
          }
        }
      }
    }
    const seen = new Set<number>();
    for (const start of links.keys()) {
      if (seen.has(start)) continue;
      const chain: number[] = [start];
      seen.add(start);
      let current = start;
      for (;;) {
        const nextId = (links.get(current) ?? []).find((n) => !seen.has(n));
        if (nextId === undefined) break;
        seen.add(nextId);
        chain.push(nextId);
        current = nextId;
      }
      if (chain.length < 4) continue;
      const pts: Pt[] = [];
      let depth = 0;
      for (const id of chain) {
        const p = point.get(id);
        if (!p) continue;
        const s = project(frame, [p[0], 0, p[1]]);
        depth += s.depth;
        pts.push([s.x * width, s.y * height]);
      }
      const closed = (links.get(current) ?? []).includes(start);
      out.push({
        d: pathOf(simplify(pts, 0.35), closed),
        opacity: Math.round(fogOf(frame, depth / chain.length) * 100) / 100,
      });
    }
  }
  return out;
}

const LON = 28;
const LAT = 10;

function stoneShape(
  stone: Placed,
  frame: Frame,
  width: number,
  height: number
): StoneShape {
  const p: [number, number, number] = [0, 0, 0];
  const pts: Pt[] = [];
  for (let la = 0; la <= LAT; la++) {
    const dy = la / LAT;
    const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
    for (let lo = 0; lo < LON; lo++) {
      const a = (lo / LON) * Math.PI * 2;
      surfacePoint(stone, Math.cos(a) * ring, dy, Math.sin(a) * ring, p);
      pts.push(screen(frame, width, height, [p[0], Math.max(0, p[1]), p[2]]));
    }
  }
  const foot: Pt[] = [];
  for (let lo = 0; lo < 36; lo++) {
    const a = (lo / 36) * Math.PI * 2;
    const c = Math.cos(stone.angle);
    const s = Math.sin(stone.angle);
    const lx = Math.cos(a) * stone.rx * 1.14;
    const lz = Math.sin(a) * stone.rz * 1.14;
    foot.push(
      screen(frame, width, height, [
        stone.x + c * lx - s * lz,
        0,
        stone.z + s * lx + c * lz,
      ])
    );
  }
  return {
    index: stone.index,
    outline: pathOf(hull(pts), true),
    foot: pathOf(foot, true),
  };
}

/** The first crest round one stone alone: the focus mark, traced by bisection. */
function focusRing(stone: Placed, frame: Frame, width: number, height: number) {
  const target = COLLAR + PITCH * 0.5;
  const pts: Pt[] = [];
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * Math.PI * 2;
    const ux = Math.cos(a);
    const uz = Math.sin(a);
    let lo = 0;
    let hi = Math.max(stone.rx, stone.rz) + 1;
    for (let n = 0; n < 24; n++) {
      const mid = (lo + hi) / 2;
      if (
        ellipseDistance(stone, stone.x + ux * mid, stone.z + uz * mid) < target
      )
        lo = mid;
      else hi = mid;
    }
    pts.push(
      screen(frame, width, height, [stone.x + ux * lo, 0, stone.z + uz * lo])
    );
  }
  return pathOf(pts, true);
}

/** The plate drawn from the model: the poster, the print and the picker's card. */
export function drawGarden(model: GardenModel, focus = -1): Drawing {
  const { frame, stones } = model;
  const width = DRAWING_WIDTH;
  const height = Math.round(DRAWING_WIDTH / frame.aspect);
  // Far stones first, so nearer ones overlap them.
  const byDepth = [...stones].sort((a, b) => a.z - b.z);
  const focused = stones[focus];
  return {
    width,
    height,
    rows: rows(model, width, height),
    rings: rings(model, width, height),
    stones: byDepth.map((s) => stoneShape(s, frame, width, height)),
    focus: focused ? focusRing(focused, frame, width, height) : null,
    labels: stones.map((s) => {
      const top = project(frame, [s.x, s.height * 1.02, s.z]);
      return {
        index: s.index,
        u: Math.round(top.x * 10000) / 10000,
        v: Math.round(top.y * 10000) / 10000,
      };
    }),
    horizon: Math.max(0, project(frame, [0, 0, -200]).y),
  };
}
