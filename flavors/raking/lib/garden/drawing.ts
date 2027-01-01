import { clipLine, clipPolygon, windowOf, type Window } from "./clip";
import {
  COLLAR,
  ellipseDistance,
  fieldDistance,
  PITCH,
  RINGS,
  smoothstep,
} from "./field";
import { FRAMES, groundAt, project, type Frame, type Vec3 } from "./frame";
import type { Placed } from "./layout";
import { lightAt } from "./light";
import type { GardenModel } from "./model";
import { surfacePoint } from "./surface";
import { CHEQUER, waveAt, type Pattern } from "./view";

type Pt = [number, number];

/** The poster's viewBox is this wide; its height follows the plate's aspect. */
export const DRAWING_WIDTH = 1000;

export type Stroke = { d: string; opacity: number };

export type StoneShape = {
  index: number;
  /** The silhouette, a closed path. */
  outline: string;
  /** The contact shadow on the gravel round its foot. */
  foot: string;
  /** The shadow it casts across the gravel, away from the light. */
  cast: string;
  /** Its lit faces, palest last: drawn soft inside the silhouette. */
  lit: string[];
};

/** Which way a figure's leader leaves its stone. */
export type LabelSide = "top" | "left" | "right" | "bottom";

export type Label = {
  index: number;
  /** Where the leader meets the stone, 0..1 across and down the plate. */
  u: number;
  v: number;
  side: LabelSide;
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
  /** Drawing units to a screen pixel as the plate is usually shown: sets the softening. */
  px: number;
};

/**
 * The light the poster is drawn under: a sun behind the garden and to the
 * right, as in the afternoon (and near where the moon stands at night), so
 * the stones are lit on their crowns and right shoulders and throw their
 * shadows forward and left, as the live scene does for most of the day.
 */
const POSTER_LIGHT = lightAt(15.5, false).dir;

const r1 = (n: number) => Math.round(n * 10) / 10;

const fogOf = (frame: Frame, depth: number) =>
  1 - smoothstep(frame.fogNear, frame.fogFar, depth);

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

/** A filled outline, cut to the window first when there is one. */
function shapeOf(points: readonly Pt[], win: Window | null): string {
  const kept = win ? clipPolygon(points, win) : points;
  return kept.length >= 3 ? pathOf(kept, true) : "";
}

/**
 * A line, cut to the window first when there is one: a closed line that
 * crosses the edge comes back open, as the runs of it that show.
 */
function lineOf(
  points: readonly Pt[],
  closed: boolean,
  win: Window | null
): string {
  if (!win) return pathOf(points, closed);
  const first = points[0];
  const runs = clipLine(closed && first ? [...points, first] : points, win);
  const whole = runs.length === 1 && runs[0]?.length === points.length + 1;
  if (closed && whole) return pathOf(points, true);
  return runs.map((run) => pathOf(run)).join("");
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
function rows(
  model: GardenModel,
  width: number,
  height: number,
  band: number
): Stroke[] {
  const { frame, stones } = model;
  const out: Stroke[] = [];
  const left: [number, number] = [0, 0];
  const right: [number, number] = [0, 0];
  let lastY = Number.POSITIVE_INFINITY;
  const nearZ = groundAt(frame, 0.5, 1.02, [0, 0])?.[1] ?? 3;
  const kNear = Math.ceil(nearZ / PITCH);
  /*
   * At least about 3px between rows as the plate is shown: the tall plate
   * is a phone's width (some 2.6 units a pixel), the wide one 768px and up.
   * Any closer and the far rows fill in to a dark band.
   */
  const minGap = frame.rowGap ?? (frame.shape === "tall" ? 7.5 : 3.6);
  for (let k = kNear; k > kNear - 400; k--) {
    const z = k * PITCH;
    const mid = project(frame, [0, 0, z]);
    const y = mid.y * height;
    if (mid.y < 0 || mid.depth > frame.fogFar) break;
    // Far rows crowd together; keep one in every few, as the eye does.
    if (lastY - y < minGap) continue;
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
      const inside = fieldDistance(stones, x, z) < band;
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

type Family = {
  /** Along the lines, and across them (unit, on the gravel). */
  along: Pt;
  across: Pt;
  /** Bends a line off its straight course (waves). */
  bend?: (t: number) => number;
  /** Where on the gravel this family is raked (the chequer's squares). */
  keep?: (x: number, z: number) => boolean;
  /** Thin far lines that crowd closer than the row gap. */
  thin: boolean;
};

const square = (v: number) => Math.floor(v / CHEQUER);

function families(pattern: Pattern): Family[] {
  if (pattern === "waves")
    return [{ along: [1, 0], across: [0, 1], bend: waveAt, thin: true }];
  if (pattern === "diagonal") {
    const a = -0.75;
    return [
      {
        along: [Math.cos(a), -Math.sin(a)],
        across: [Math.sin(a), Math.cos(a)],
        thin: true,
      },
    ];
  }
  if (pattern === "chequer")
    return [
      {
        along: [1, 0],
        across: [0, 1],
        keep: (x, z) => (square(x) + square(z)) % 2 === 0,
        thin: false,
      },
      {
        along: [0, 1],
        across: [1, 0],
        keep: (x, z) => Math.abs(square(x) + square(z)) % 2 === 1,
        thin: false,
      },
    ];
  return [{ along: [1, 0], across: [0, 1], thin: true }];
}

/** The gravel the frame can see, as a box on the ground. */
function visibleBox(frame: Frame) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  const at: [number, number] = [0, 0];
  for (let j = 0; j <= 12; j++) {
    for (let i = 0; i <= 12; i++) {
      const hit = groundAt(
        frame,
        -0.04 + (i / 12) * 1.08,
        -0.04 + (j / 12) * 1.08,
        at
      );
      if (!hit) continue;
      const depth = project(frame, [hit[0], 0, hit[1]]).depth;
      if (depth > frame.fogFar * 1.05) continue;
      x0 = Math.min(x0, hit[0]);
      x1 = Math.max(x1, hit[0]);
      z0 = Math.min(z0, hit[1]);
      z1 = Math.max(z1, hit[1]);
    }
  }
  return x0 <= x1 ? { x0, x1, z0, z1 } : null;
}

/**
 * Any raking pattern from any eye: each family of parallel (or bent)
 * lines, a crest every pitch, sampled along the gravel and broken where
 * the rings begin, where the family stops (the chequer) or off the plate.
 */
function patternRows(
  model: GardenModel,
  width: number,
  height: number,
  band: number,
  pattern: Pattern
): Stroke[] {
  const { frame, stones } = model;
  const box = visibleBox(frame);
  if (!box) return [];
  const minGap = frame.rowGap ?? (frame.shape === "tall" ? 7.5 : 3.6);
  const corners: Pt[] = [
    [box.x0, box.z0],
    [box.x1, box.z0],
    [box.x0, box.z1],
    [box.x1, box.z1],
  ];
  const step = 0.014;
  const out: Stroke[] = [];
  for (const family of families(pattern)) {
    const [ax, az] = family.along;
    const [nx, nz] = family.across;
    const cs = corners.map(([x, z]) => x * nx + z * nz);
    const ts = corners.map(([x, z]) => x * ax + z * az);
    const t0 = Math.min(...ts) - 0.1;
    const t1 = Math.max(...ts) + 0.1;
    const reach = family.bend ? 0.06 : 0;
    const k0 = Math.ceil((Math.min(...cs) - reach) / PITCH);
    const k1 = Math.floor((Math.max(...cs) + reach) / PITCH);
    // Near lines first, so thinning keeps the near ones.
    const tx = frame.target[0] * ax + frame.target[2] * az;
    const lines: { k: number; depth: number; mark: Pt }[] = [];
    for (let k = k0; k <= k1; k++) {
      const c = k * PITCH + (family.bend?.(tx) ?? 0);
      const mx = ax * tx + nx * c;
      const mz = az * tx + nz * c;
      const s = project(frame, [mx, 0, mz]);
      lines.push({ k, depth: s.depth, mark: [s.x * width, s.y * height] });
    }
    lines.sort((a, b) => a.depth - b.depth);
    const kept: Pt[] = [];
    for (const line of lines) {
      if (line.depth <= 0) continue;
      if (family.thin) {
        const crowded = kept.some(
          (p) => Math.hypot(p[0] - line.mark[0], p[1] - line.mark[1]) < minGap
        );
        if (crowded) continue;
        kept.push(line.mark);
      }
      let d = "";
      let run: Pt[] = [];
      let depthSum = 0;
      let depthN = 0;
      const flush = () => {
        if (run.length >= 2) d += pathOf(simplify(run, 0.35));
        run = [];
      };
      for (let t = t0; t <= t1; t += step) {
        const c = line.k * PITCH + (family.bend?.(t) ?? 0);
        const x = ax * t + nx * c;
        const z = az * t + nz * c;
        const s = project(frame, [x, 0, z]);
        const shown =
          s.depth > 0.05 &&
          s.depth < frame.fogFar &&
          s.x > -0.03 &&
          s.x < 1.03 &&
          s.y > -0.03 &&
          s.y < 1.03 &&
          (family.keep?.(x, z) ?? true) &&
          fieldDistance(stones, x, z) >= band;
        if (!shown) {
          flush();
          continue;
        }
        run.push([s.x * width, s.y * height]);
        depthSum += s.depth;
        depthN += 1;
      }
      flush();
      if (d && depthN)
        out.push({
          d,
          opacity: Math.round(fogOf(frame, depthSum / depthN) * 100) / 100,
        });
    }
  }
  return out;
}

/**
 * Marching squares over the blended field, one pass per ring crest, the
 * segments chained into polylines through the grid edges they share.
 */
function rings(
  model: GardenModel,
  width: number,
  height: number,
  count: number,
  win: Window | null
): Stroke[] {
  const { frame, stones } = model;
  if (stones.length === 0) return [];
  const pad = COLLAR + count * PITCH + 0.08;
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
  const crests = Array.from(
    { length: count },
    (_, i) => COLLAR + (i + 0.5) * PITCH
  );
  for (const level of crests) {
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
      const d = lineOf(simplify(pts, 0.35), closed, win);
      if (!d) continue;
      out.push({
        d,
        opacity: Math.round(fogOf(frame, depth / chain.length) * 100) / 100,
      });
    }
  }
  return out;
}

const LON = 28;
const LAT = 10;

type Silhouette = StoneShape & { hull: Pt[] };

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function stoneShape(
  stone: Placed,
  frame: Frame,
  width: number,
  height: number,
  light: Vec3 = POSTER_LIGHT,
  win: Window | null = null
): Silhouette {
  const p: [number, number, number] = [0, 0, 0];
  const grid: Vec3[] = [];
  const pts: Pt[] = [];
  for (let la = 0; la <= LAT; la++) {
    const dy = la / LAT;
    const ring = Math.sqrt(Math.max(0, 1 - dy * dy));
    for (let lo = 0; lo < LON; lo++) {
      const a = (lo / LON) * Math.PI * 2;
      surfacePoint(stone, Math.cos(a) * ring, dy, Math.sin(a) * ring, p);
      const q: Vec3 = [p[0], Math.max(0, p[1]), p[2]];
      grid.push(q);
      pts.push(screen(frame, width, height, q));
    }
  }
  const foot: Pt[] = [];
  const footGround: Pt[] = [];
  for (let lo = 0; lo < 36; lo++) {
    const a = (lo / 36) * Math.PI * 2;
    const c = Math.cos(stone.angle);
    const s = Math.sin(stone.angle);
    const lx = Math.cos(a) * stone.rx * 1.14;
    const lz = Math.sin(a) * stone.rz * 1.14;
    const gx = stone.x + c * lx - s * lz;
    const gz = stone.z + s * lx + c * lz;
    footGround.push([gx, gz]);
    foot.push(screen(frame, width, height, [gx, 0, gz]));
  }
  const outline = hull(pts);

  // Light on the faces the eye can see: sky from above, the sun direct.
  const at = (la: number, lo: number) =>
    grid[Math.min(LAT, Math.max(0, la)) * LON + (((lo % LON) + LON) % LON)];
  const shade: { pt: Pt; b: number }[] = [];
  let brightest = 0;
  for (let la = 0; la <= LAT; la++) {
    for (let lo = 0; lo < LON; lo++) {
      const here = at(la, lo);
      const e = at(la, lo + 1);
      const w = at(la, lo - 1);
      const n0 = at(la + 1, lo);
      const s0 = at(la - 1, lo);
      const pt = pts[la * LON + lo];
      if (!here || !e || !w || !n0 || !s0 || !pt) continue;
      const u: Vec3 = [e[0] - w[0], e[1] - w[1], e[2] - w[2]];
      const v: Vec3 = [n0[0] - s0[0], n0[1] - s0[1], n0[2] - s0[2]];
      let n: Vec3 = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
      const out: Vec3 = [here[0] - stone.x, here[1], here[2] - stone.z];
      if (dot3(n, out) < 0) n = [-n[0], -n[1], -n[2]];
      const len = Math.hypot(n[0], n[1], n[2]);
      if (len < 1e-9) continue;
      n = [n[0] / len, n[1] / len, n[2] / len];
      const toEye: Vec3 = [
        frame.eye[0] - here[0],
        frame.eye[1] - here[1],
        frame.eye[2] - here[2],
      ];
      if (dot3(n, toEye) <= 0) continue;
      const b = 0.3 * (0.5 + 0.5 * n[1]) + Math.max(0, dot3(n, light));
      brightest = Math.max(brightest, b);
      shade.push({ pt, b });
    }
  }
  const lit: string[] = [];
  for (const level of [0.38, 0.55, 0.7, 0.84, 0.94]) {
    const cut = brightest * level;
    const keep = shade.filter((s) => s.b >= cut).map((s) => s.pt);
    const d = keep.length >= 3 ? shapeOf(hull(keep), win) : "";
    if (d) lit.push(d);
  }

  // The cast shadow: every point of the stone carried down the light's
  // line to the gravel, with the foot, as one outline.
  const castPts: Pt[] = footGround.map(([x, z]) =>
    screen(frame, width, height, [x, 0, z])
  );
  const ly = Math.max(0.12, light[1]);
  for (const q of grid) {
    if (q[1] <= 0.002) continue;
    const t = q[1] / ly;
    castPts.push(
      screen(frame, width, height, [
        q[0] - light[0] * t,
        0,
        q[2] - light[2] * t,
      ])
    );
  }
  return {
    index: stone.index,
    hull: outline,
    outline: shapeOf(outline, win),
    foot: shapeOf(foot, win),
    cast: shapeOf(hull(castPts), win),
    lit,
  };
}

/** The first crest round one stone alone: the focus mark, traced by bisection. */
export function focusRing(
  stone: Placed,
  frame: Frame,
  width: number,
  height: number
) {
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

/*
 * A figure's size on the plate, in drawing units per em of its type: the
 * tag is set at min(1.25cqw, 12px) on the wide plate and min(2.6cqw, 12px)
 * on the tall one, so an em is at most 12.5 or 26 thousandths of the width.
 * The box below is the figure (1.6em by 1.3em), its leader (1.6em) and
 * the gap to the stone (0.5em), as styles.css sets them.
 */
const EM: Record<"wide" | "tall", number> = { wide: 12.5, tall: 26 };
const FIGURE_W = 1.6;
const FIGURE_H = 1.3;
const LEADER = 1.6;
const GAP = 0.5;

type Box = { x0: number; y0: number; x1: number; y1: number };

function inside(poly: readonly Pt[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (!a || !b) continue;
    if (
      a[1] > y !== b[1] > y &&
      x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]
    )
      hit = !hit;
  }
  return hit;
}

/** The hull's extent across at height y, or null where it does not reach. */
function spanAt(poly: readonly Pt[], y: number): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (!a || !b || a[1] > y === b[1] > y) continue;
    const x = a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  return lo <= hi ? [lo, hi] : null;
}

const overlaps = (a: Box, b: Box) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/**
 * Sets each stone's figure where it plainly belongs to that stone: above
 * it on a vertical leader if that is clear of every other stone and
 * figure, else beside it on a level leader, else below its foot, else
 * wherever it collides least. Nearer stones choose first, since they hide more of the plate.
 */
function placeLabels(
  silhouettes: readonly Silhouette[],
  em: number,
  width: number,
  height: number
): Label[] {
  const taken: Box[] = [];
  const out: Label[] = [];
  const ordered = [...silhouettes].sort((a, b) => {
    const ya = Math.max(...a.hull.map((p) => p[1]));
    const yb = Math.max(...b.hull.map((p) => p[1]));
    return yb - ya;
  });
  for (const own of ordered) {
    const ys = own.hull.map((p) => p[1]);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    const crown = spanAt(own.hull, top + 0.5) ?? [0, 0];
    const midY = top + (bottom - top) * 0.45;
    const mid = spanAt(own.hull, midY) ?? crown;
    const fw = FIGURE_W * em;
    const fh = FIGURE_H * em;
    const reach = (LEADER + GAP) * em;
    const candidates: { side: LabelSide; at: Pt; box: Box; leader: Box }[] = [];
    const cx = (crown[0] + crown[1]) / 2;
    candidates.push({
      side: "top",
      at: [cx, top],
      box: {
        x0: cx - fw / 2,
        y0: top - reach - fh,
        x1: cx + fw / 2,
        y1: top - reach,
      },
      leader: {
        x0: cx - 0.5,
        y0: top - reach,
        x1: cx + 0.5,
        y1: top - GAP * em,
      },
    });
    candidates.push({
      side: "left",
      at: [mid[0], midY],
      box: {
        x0: mid[0] - reach - fw,
        y0: midY - fh / 2,
        x1: mid[0] - reach,
        y1: midY + fh / 2,
      },
      leader: {
        x0: mid[0] - reach,
        y0: midY - 0.5,
        x1: mid[0] - GAP * em,
        y1: midY + 0.5,
      },
    });
    candidates.push({
      side: "right",
      at: [mid[1], midY],
      box: {
        x0: mid[1] + reach,
        y0: midY - fh / 2,
        x1: mid[1] + reach + fw,
        y1: midY + fh / 2,
      },
      leader: {
        x0: mid[1] + GAP * em,
        y0: midY - 0.5,
        x1: mid[1] + reach,
        y1: midY + 0.5,
      },
    });
    const foot = spanAt(own.hull, bottom - 0.5) ?? crown;
    const fx = (foot[0] + foot[1]) / 2;
    candidates.push({
      side: "bottom",
      at: [fx, bottom],
      box: {
        x0: fx - fw / 2,
        y0: bottom + reach,
        x1: fx + fw / 2,
        y1: bottom + reach + fh,
      },
      leader: {
        x0: fx - 0.5,
        y0: bottom + GAP * em,
        x1: fx + 0.5,
        y1: bottom + reach,
      },
    });
    let best = candidates[0];
    let bestCost = Infinity;
    for (const c of candidates) {
      let cost = 0;
      // Off the plate, or into its faded sides, reads as lost.
      if (
        c.box.x0 < width * 0.07 ||
        c.box.x1 > width * 0.93 ||
        c.box.y0 < 0 ||
        c.box.y1 > height * 0.96
      )
        cost += 50;
      for (const other of taken) if (overlaps(c.box, other)) cost += 40;
      for (const other of silhouettes) {
        if (other === own) continue;
        for (const b of [c.box, c.leader]) {
          for (let i = 0; i <= 4; i++) {
            for (let j = 0; j <= 2; j++) {
              const x = b.x0 + ((b.x1 - b.x0) * i) / 4;
              const y = b.y0 + ((b.y1 - b.y0) * j) / 2;
              if (inside(other.hull, x, y)) cost += 1;
            }
          }
        }
      }
      if (cost < bestCost) {
        best = c;
        bestCost = cost;
      }
      if (cost === 0) break;
    }
    if (!best) continue;
    taken.push(best.box);
    out.push({
      index: own.index,
      u: Math.round((best.at[0] / width) * 10000) / 10000,
      v: Math.round((best.at[1] / height) * 10000) / 10000,
      side: best.side,
    });
  }
  return out.sort((a, b) => a.index - b.index);
}

/** Where the gravel meets the sky, 0..1 down the plate. */
function horizonOf(frame: Frame): number {
  const fx = frame.forward[0];
  const fz = frame.forward[2];
  const len = Math.hypot(fx, fz) || 1;
  const far: Vec3 = [
    frame.eye[0] + (fx / len) * 200,
    0,
    frame.eye[2] + (fz / len) * 200,
  ];
  return Math.max(0, project(frame, far).y);
}

/** Drawing units per screen pixel, by plate shape, as the plates are usually shown. */
const PX: Record<"wide" | "tall", number> = { wide: 0.8, tall: 2.4 };

/**
 * The plate drawn from the model: the poster, the print and the picker's
 * card. Everything is cut to the plate's picture (and a margin), as a low
 * eye projects the rings and stones beside it far off the plate; a drawing
 * shown turned (the stone plan) passes `clip: false` to keep it whole.
 */
export function drawGarden(
  model: GardenModel,
  focus = -1,
  px?: number,
  clip = true
): Drawing {
  const { frame, stones } = model;
  const pattern = model.pattern ?? "rows";
  const ringCount = model.rings ?? RINGS;
  const band = COLLAR + ringCount * PITCH;
  const width = DRAWING_WIDTH;
  const height = Math.round(DRAWING_WIDTH / frame.aspect);
  const win = clip ? windowOf(width, height) : null;
  const silhouettes = stones.map((s) =>
    stoneShape(s, frame, width, height, model.light, win)
  );
  // Far stones first, so nearer ones overlap them.
  const byDepth = stones
    .map((s, i) => ({ z: s.z, shape: silhouettes[i] }))
    .sort((a, b) => a.z - b.z);
  const focused = stones[focus];
  return {
    width,
    height,
    // The veranda's own two views keep their straight-row drawing exactly.
    rows:
      pattern === "rows" && frame === FRAMES[frame.shape]
        ? rows(model, width, height, band)
        : patternRows(model, width, height, band, pattern),
    rings: rings(model, width, height, ringCount, win),
    // A stone wholly off the picture, shadow and all, is not drawn.
    stones: byDepth.flatMap(({ shape }) =>
      shape && (shape.outline || shape.cast || shape.foot)
        ? [
            {
              index: shape.index,
              outline: shape.outline,
              foot: shape.foot,
              cast: shape.cast,
              lit: shape.lit,
            },
          ]
        : []
    ),
    focus: focused ? focusRing(focused, frame, width, height) : null,
    labels: placeLabels(silhouettes, EM[frame.shape], width, height),
    horizon: frame.overhead ? 0 : horizonOf(frame),
    px: px ?? PX[frame.shape],
  };
}
