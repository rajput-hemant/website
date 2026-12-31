import { pt, type Pt } from "./path";
import { JOB_SIZE } from "./pattern";
import { endsOf, type Fill, type Sign } from "./sign";
import {
  BEHIND,
  ELECTRODE_GIRTH,
  ELECTRODE_LENGTH,
  FACE,
  unitPath,
} from "./tube";
import { project, VIEW_UNIT, viewOf } from "./view";

/** Drawing units to the x-height: a pattern drawn at 100 to the x-height. */
export const UNIT = 100;
/** Room around the sign on its pattern, in x-heights. */
const MARGIN = 0.9;

const whole = (v: number) => {
  const n = Math.round(v);
  return Object.is(n, -0) ? 0 : n;
};

/**
 * The points of a line worth keeping (Ramer-Douglas-Peucker): every
 * point left out lies within `tolerance` of the line kept.
 */
function simplify(xs: number[], ys: number[], tolerance: number): number[] {
  const n = xs.length;
  if (n < 3) return xs.map((_, i) => i);
  const kept = new Array<boolean>(n).fill(false);
  kept[0] = kept[n - 1] = true;
  const stack: [number, number][] = [[0, n - 1]];
  for (let span = stack.pop(); span; span = stack.pop()) {
    const [a, b] = span;
    const ax = xs[a] ?? 0;
    const ay = ys[a] ?? 0;
    const dx = (xs[b] ?? 0) - ax;
    const dy = (ys[b] ?? 0) - ay;
    const len = Math.hypot(dx, dy);
    let far = -1;
    let most = tolerance;
    for (let i = a + 1; i < b; i++) {
      const px = (xs[i] ?? 0) - ax;
      const py = (ys[i] ?? 0) - ay;
      const off =
        len > 1e-9 ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
      if (off > most) {
        most = off;
        far = i;
      }
    }
    if (far >= 0) {
      kept[far] = true;
      stack.push([a, far], [far, b]);
    }
  }
  const out: number[] = [];
  kept.forEach((k, i) => {
    if (k) out.push(i);
  });
  return out;
}

/** A whole number for path data: the sign is its own separator. */
const num = (v: number, first: boolean) =>
  first || v < 0 ? String(v) : ` ${v}`;

/**
 * A line as compact path data: the points worth keeping (within
 * `tolerance` drawing units), on whole units, the first as a moveto and
 * the rest as relative linetos ("M-475 -85l-5-5 3 0"), so a sign's paths
 * are about a third the size the absolute tenths were and draw the same
 * to well under a CSS pixel. Empty for fewer than two distinct points.
 */
export function compactPath(
  xs: readonly number[],
  ys: readonly number[],
  tolerance: number
): string {
  const keep = simplify([...xs], [...ys], tolerance);
  let d = "";
  let lx = 0;
  let ly = 0;
  let n = 0;
  for (const i of keep) {
    const x = whole(xs[i] ?? 0);
    const y = whole(ys[i] ?? 0);
    if (n > 0 && x === lx && y === ly) continue;
    if (n === 0) d += `M${x}${num(y, false)}`;
    else {
      const dx = x - lx;
      const dy = y - ly;
      d += `${n === 1 ? "l" : ""}${num(dx, n === 1)}${num(dy, false)}`;
    }
    lx = x;
    ly = y;
    n++;
  }
  return n > 1 ? d : "";
}

/** Drawing units a sign's simplified line may stray: a hair at any size it is shown. */
const SIGN_TOLERANCE = 0.5;

/** Points as an SVG path (y down), in drawing units. */
export function pathOf(points: readonly Pt[]): string {
  return compactPath(
    points.map((p) => p.x * UNIT),
    points.map((p) => -p.y * UNIT),
    SIGN_TOLERANCE
  );
}

export type UnitDrawing = {
  fill: Fill;
  /** The lit runs, and the painted (blockout) runs behind. */
  lit: string;
  back: string;
  /** Electrode positions, drawing units. */
  electrodes: { x: number; y: number }[];
};

export type SignDrawing = {
  viewBox: string;
  width: number;
  height: number;
  /** The tube's width, drawing units. */
  tube: number;
  units: UnitDrawing[];
};

/** A sign as paths for a drawing: the same geometry the live bench bends. */
export function drawingOf(sign: Sign, margin = MARGIN): SignDrawing {
  const { box } = sign;
  const x = (box.x0 - margin) * UNIT;
  const y = -(box.y1 + margin) * UNIT;
  const width = (box.x1 - box.x0 + margin * 2) * UNIT;
  const height = (box.y1 - box.y0 + margin * 2) * UNIT;
  const units = sign.units.map((unit): UnitDrawing => {
    const ends = endsOf(unit);
    return {
      fill: unit.fill,
      lit: unit.runs
        .filter((r) => r.lit)
        .map((r) => pathOf(r.points))
        .join(""),
      back: unit.runs
        .filter((r) => !r.lit)
        .map((r) => pathOf(r.points))
        .join(""),
      electrodes: ends
        ? [ends.start, ends.end].map((p) => ({
            x: Math.round(p.x * UNIT),
            y: Math.round(-p.y * UNIT),
          }))
        : [],
    };
  });
  return {
    viewBox: `${Math.round(x)} ${Math.round(y)} ${Math.round(width)} ${Math.round(height)}`,
    width,
    height,
    tube: sign.radius * 2 * UNIT,
    units,
  };
}

/* ---- the bench as the eye sees it ---- */

/** Drawing units a simplified line may stray: under half a CSS pixel. */
const TOLERANCE = 0.6;

export type BenchUnitDrawing = {
  fill: Fill;
  /** The glass at the face, and the painted runs behind it (drops included). */
  lit: string;
  back: string;
  /** Each electrode's housing, as a short thick line, and its lead. */
  housings: string;
  leads: string;
  /** The pattern on the paper beneath: centre line, back-bends dashed. */
  line: string;
  dashed: string;
  /** The rings drawn on the pattern where the electrodes go. */
  rings: { cx: number; cy: number; rx: number; ry: number }[];
};

export type BenchDrawing = {
  /** The frame, centred on the eye's aim: fitted with `xMidYMid meet`. */
  viewBox: string;
  /** Room enough for everything drawn beyond the frame. */
  bounds: { x: number; y: number; width: number; height: number };
  /** The tube's width at the face, and an electrode housing's. */
  tube: number;
  housing: number;
  /** The pattern's lines on the paper. */
  pen: number;
  dash: [number, number];
  guides: { x1: number; x2: number; y: number }[];
  units: BenchUnitDrawing[];
  /** Where the job is written on the pattern, and how large. */
  job: { x: number; y: number; size: number; lead: number };
};

/**
 * The sign on its pattern as the live bench's camera sees it: every point
 * of the same 3D centre line the mesh is built on, projected through the
 * same eye, so the drawing and the live bench line up at the hand-off.
 * Units are `VIEW_UNIT` to the tangent; y runs down.
 */
export function benchDrawingOf(sign: Sign): BenchDrawing {
  const view = viewOf(sign);
  const p = { x: 0, y: 0, depth: 1 };
  const k = VIEW_UNIT;
  /** A 3D line projected, simplified to within `TOLERANCE`, as path data. */
  const trail = (points: readonly Pt[], z?: number) => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (const q of points) {
      project(view, q.x, q.y, z ?? q.z, p);
      xs.push(p.x * k);
      ys.push(-p.y * k);
    }
    return compactPath(xs, ys, TOLERANCE);
  };
  const scaleAt = (z: number) => {
    project(view, view.target.x, view.target.y, z, p);
    return k / p.depth;
  };
  const face = scaleAt(FACE);
  const paper = scaleAt(0);
  const bendRadius = Math.max(sign.radius * 2.2, 0.08);
  const units = sign.units.map((unit): BenchUnitDrawing => {
    const path = unitPath(unit, bendRadius);
    let lit = "";
    let back = "";
    // Split the line where it passes the face, sharing the point it turns at.
    let run: Pt[] = [];
    let behind: boolean | null = null;
    const flush = () => {
      if (run.length > 1) {
        if (behind) back += trail(run);
        else lit += trail(run);
      }
    };
    for (const q of path) {
      const b = q.z < BEHIND;
      if (behind !== null && b !== behind) {
        const last = run[run.length - 1];
        flush();
        run = last ? [last] : [];
      }
      behind = b;
      run.push(q);
    }
    flush();
    let housings = "";
    let leads = "";
    const ends: [Pt | undefined, Pt | undefined][] = [
      [path[0], path[1]],
      [path[path.length - 1], path[path.length - 2]],
    ];
    for (const [end, inner] of ends) {
      if (!end || !inner) continue;
      const dir = end.x >= inner.x ? 1 : -1;
      const foot = end.x + dir * ELECTRODE_LENGTH;
      const R = sign.radius * ELECTRODE_GIRTH;
      housings += trail([
        pt(end.x + dir * 0.06, end.y, end.z),
        pt(foot - dir * R * 0.6, end.y, end.z),
      ]);
      leads += trail([
        pt(foot, end.y, end.z),
        pt(foot + dir * 0.12, end.y, end.z),
        pt(foot + dir * 0.2, end.y, 0.014),
        pt(foot + dir * 0.55, end.y - 0.1, 0.014),
      ]);
    }
    const rings: BenchUnitDrawing["rings"] = [];
    const flat = endsOf(unit);
    if (flat) {
      for (const e of [flat.start, flat.end]) {
        const r = sign.radius * 1.9;
        project(view, e.x, e.y, 0, p);
        const cx = p.x * k;
        const cy = -p.y * k;
        project(view, e.x, e.y + r, 0, p);
        const ry = Math.abs(-p.y * k - cy);
        rings.push({
          cx: Math.round(cx * 10) / 10,
          cy: Math.round(cy * 10) / 10,
          rx: Math.round(r * paper * 10) / 10,
          ry: Math.round(ry * 10) / 10,
        });
      }
    }
    return {
      fill: unit.fill,
      lit,
      back,
      housings,
      leads,
      line: unit.runs
        .filter((r) => r.lit)
        .map((r) => trail(r.points, 0))
        .join(""),
      dashed: unit.runs
        .filter((r) => !r.lit)
        .map((r) => trail(r.points, 0))
        .join(""),
      rings,
    };
  });
  const scale = sign.monogram ? 1.5 : 1;
  const guides = sign.legend.flatMap((_, i) =>
    [0, 1].map((g) => {
      const yy = (-i * 2.5 + g) * scale;
      project(view, sign.box.x0 - 0.9, yy, 0, p);
      const x1 = p.x * k;
      const y = -p.y * k;
      project(view, sign.box.x1 + 0.9, yy, 0, p);
      return {
        x1: Math.round(x1),
        x2: Math.round(p.x * k),
        y: Math.round(y * 10) / 10,
      };
    })
  );
  project(view, sign.box.x0 - 0.9, sign.box.y0 - 0.85, 0, p);
  // Lettered on the paper nearer the eye than the sign's middle: its scale.
  const near = k / p.depth;
  const job = {
    x: Math.round(p.x * k),
    y: Math.round(-p.y * k),
    size: Math.round(JOB_SIZE * near * 10) / 10,
    lead: Math.round(JOB_SIZE * 1.5 * near * 10) / 10,
  };
  const hw = view.hw * k;
  const hh = view.hh * k;
  const r = (v: number) => Math.round(v);
  return {
    viewBox: `${r(-hw)} ${r(-hh)} ${r(hw * 2)} ${r(hh * 2)}`,
    bounds: {
      x: r(-hw * 4),
      y: r(-hh * 4),
      width: r(hw * 8),
      height: r(hh * 8),
    },
    tube: Math.round(sign.radius * 2 * face * 10) / 10,
    housing: Math.round(sign.radius * ELECTRODE_GIRTH * 2 * face * 10) / 10,
    pen: Math.round(0.022 * paper * 10) / 10,
    dash: [
      Math.round(0.08 * paper * 10) / 10,
      Math.round(0.07 * paper * 10) / 10,
    ],
    guides,
    units,
    job,
  };
}

/**
 * Where a sign drawn with `margin` (as the wall hangs it) lies on its
 * bench: the box of its face seen through the bench's eye, as
 * percentages of the poster's frame, and that frame's aspect (the
 * poster's view box, fitted `xMidYMid meet` in the stage). The sign
 * lifted off the wall lands on this box, so it settles where the bench
 * draws it.
 */
export function liftOf(
  sign: Sign,
  margin: number
): {
  aspect: number;
  left: number;
  top: number;
  width: number;
  height: number;
} {
  const view = viewOf(sign);
  const k = VIEW_UNIT;
  const vw = Math.round(view.hw * k * 2);
  const vh = Math.round(view.hh * k * 2);
  const p = { x: 0, y: 0, depth: 1 };
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  const { box } = sign;
  for (const x of [box.x0 - margin, box.x1 + margin])
    for (const y of [box.y0 - margin, box.y1 + margin]) {
      project(view, x, y, FACE, p);
      x0 = Math.min(x0, p.x * k);
      x1 = Math.max(x1, p.x * k);
      y0 = Math.min(y0, -p.y * k);
      y1 = Math.max(y1, -p.y * k);
    }
  const pc = (v: number) => Math.round(v * 10000) / 100;
  return {
    aspect: vh > 0 ? Math.round((vw / vh) * 1000) / 1000 : 1,
    left: pc((x0 + vw / 2) / vw),
    top: pc((y0 + vh / 2) / vh),
    width: pc((x1 - x0) / vw),
    height: pc((y1 - y0) / vh),
  };
}
