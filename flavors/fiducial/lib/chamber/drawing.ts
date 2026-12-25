import type { ChamberEvent } from "./events";
import { FRAMES, project, windowDistance, type Frame } from "./frame";
import { eventTracks, type ChamberModel } from "./model";
import {
  integrate,
  POINTS,
  restField,
  ROW_FLOATS,
  type Field,
  type TrackKind,
  type TrackSpec,
} from "./tracks";

type Pt = [number, number];

export type DrawnTrack = {
  d: string;
  /** The track's row in the model, so a bent field can redraw it. */
  row: number;
  kind: TrackKind;
  event: number;
  /** Mean depth, -1 (back glass) to 1 (front glass): far tracks are paler. */
  depth: number;
  /** Mean ionisation 0..1: slow particles leave denser bubbles. */
  ion: number;
};

export type LabelSide = "l" | "r";

export type Label = {
  index: number;
  /** The vertex, in drawing units. */
  vx: number;
  vy: number;
  /** The centre of the circled figure, in drawing units. */
  x: number;
  y: number;
  /** Fractions of the plate, for CSS. */
  u: number;
  v: number;
  /** Which way the name runs when it is shown. */
  side: LabelSide;
  /** The leader, from near the vertex to the circle. */
  leader: [Pt, Pt];
  /** A scanner's grease-pencil loop round the vertex, drawn on selection. */
  ring: string;
};

export type Box = { x0: number; y0: number; x1: number; y1: number };

export type Drawing = {
  width: number;
  height: number;
  tracks: DrawnTrack[];
  labels: Label[];
  /** The window's outline, in drawing units. */
  window: string;
  /** The window's bounds in drawing units, for the ground's glow. */
  glow: { cx: number; cy: number; rx: number; ry: number };
};

/** The circled figure: its diameter, and its gap from the vertex, in em. */
export const FIGURE_EM = 1.9;
export const GAP_EM = 0.95;

/** Douglas-Peucker in place: keeps the points that bend the line. */
export function simplify(points: readonly Pt[], tolerance: number): Pt[] {
  if (points.length < 3) return [...points];
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const range = stack.pop();
    if (!range) break;
    const [a, b] = range;
    const pa = points[a];
    const pb = points[b];
    if (!pa || !pb) continue;
    const dx = pb[0] - pa[0];
    const dy = pb[1] - pa[1];
    const len = Math.hypot(dx, dy);
    let worst = -1;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const p = points[i];
      if (!p) continue;
      const dist =
        len < 1e-9
          ? Math.hypot(p[0] - pa[0], p[1] - pa[1])
          : Math.abs(dy * p[0] - dx * p[1] + pb[0] * pa[1] - pb[1] * pa[0]) /
            len;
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

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

function pathOf(points: readonly Pt[]): string {
  let d = "";
  points.forEach((p, i) => {
    d += `${i === 0 ? "M" : "L"}${f1(p[0])} ${f1(p[1])}`;
  });
  return d;
}

/** The window as an SVG path in drawing units. */
export function windowPath(frame: Frame): string {
  const w = frame.window;
  const tl = project(frame, w.cx - w.hx, w.cy + w.hy, 0);
  const br = project(frame, w.cx + w.hx, w.cy - w.hy, 0);
  const r = (w.r / frame.halfW) * (frame.width / 2);
  const [x0, y0] = tl;
  const [x1, y1] = br;
  return [
    `M${f1(x0 + r)} ${f1(y0)}`,
    `H${f1(x1 - r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x1)} ${f1(y0 + r)}`,
    `V${f1(y1 - r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x1 - r)} ${f1(y1)}`,
    `H${f1(x0 + r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x0)} ${f1(y1 - r)}`,
    `V${f1(y0 + r)}`,
    `A${f1(r)} ${f1(r)} 0 0 1 ${f1(x0 + r)} ${f1(y0)}Z`,
  ].join("");
}

export const overlaps = (a: Box, b: Box) =>
  a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

/** The directions a figure may sit in, most preferred first: behind the beam. */
const DIRECTIONS: Pt[] = [
  [-0.74, -0.68],
  [-0.74, 0.68],
  [0, -1],
  [0, 1],
  [-1, 0],
  [0.6, -0.8],
  [0.6, 0.8],
  [1, 0],
];

/**
 * Sets each event's circled figure beside its own vertex: behind it (the
 * tracks fan forward), never on another figure, another vertex or off the
 * window, and as clear of tracks as it can be. Two passes, so an early
 * figure can make way for a crowded later one.
 */
export function placeLabels(
  vertices: readonly Pt[],
  trackPoints: readonly Pt[],
  frame: Frame
): Label[] {
  const em = frame.em;
  const size = FIGURE_EM * em;
  const half = size / 2;
  const reach = GAP_EM * em + half;
  const scale = frame.width / (2 * frame.halfW);
  const inWindow = (x: number, y: number) =>
    windowDistance(
      frame.window,
      (x / frame.width) * 2 * frame.halfW - frame.halfW,
      frame.halfH - (y / frame.height) * 2 * frame.halfH
    ) *
      scale <
    -0.35 * em;
  const chosen = new Array<number>(vertices.length).fill(-1);
  const boxOf = (i: number, dir: number): Box | null => {
    const v = vertices[i];
    const d = DIRECTIONS[dir];
    if (!v || !d) return null;
    const cx = v[0] + d[0] * reach;
    const cy = v[1] + d[1] * reach;
    return { x0: cx - half, y0: cy - half, x1: cx + half, y1: cy + half };
  };
  const cost = (i: number, dir: number) => {
    const box = boxOf(i, dir);
    if (!box) return Infinity;
    let c = dir * 0.6;
    if (
      !inWindow(box.x0, box.y0) ||
      !inWindow(box.x1, box.y0) ||
      !inWindow(box.x0, box.y1) ||
      !inWindow(box.x1, box.y1)
    )
      c += 400;
    const pad = 0.3 * em;
    const grown = {
      x0: box.x0 - pad,
      y0: box.y0 - pad,
      x1: box.x1 + pad,
      y1: box.y1 + pad,
    };
    vertices.forEach((v, j) => {
      if (
        v[0] > grown.x0 &&
        v[0] < grown.x1 &&
        v[1] > grown.y0 &&
        v[1] < grown.y1
      )
        c += 300;
      if (j === i) return;
      const other = chosen[j] ?? -1;
      if (other < 0) return;
      const ob = boxOf(j, other);
      if (ob && overlaps(grown, ob)) c += 300;
    });
    let hits = 0;
    for (const p of trackPoints) {
      if (p[0] > box.x0 && p[0] < box.x1 && p[1] > box.y0 && p[1] < box.y1)
        hits++;
    }
    return c + Math.min(hits, 40) * 0.25;
  };
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < vertices.length; i++) {
      let best = 0;
      let bestCost = Infinity;
      for (let dir = 0; dir < DIRECTIONS.length; dir++) {
        const c = cost(i, dir);
        if (c < bestCost) {
          bestCost = c;
          best = dir;
        }
      }
      chosen[i] = best;
    }
  }
  return vertices.map((v, index) => {
    const dir = DIRECTIONS[chosen[index] ?? 0] ?? [0, -1];
    const x = v[0] + dir[0] * reach;
    const y = v[1] + dir[1] * reach;
    const start = 0.28 * em;
    const end = reach - half;
    return {
      index,
      vx: v[0],
      vy: v[1],
      x,
      y,
      u: x / frame.width,
      v: y / frame.height,
      side: dir[0] > 0.1 ? "r" : "l",
      leader: [
        [v[0] + dir[0] * start, v[1] + dir[1] * start],
        [v[0] + dir[0] * end, v[1] + dir[1] * end],
      ],
      ring: pencilRing(v[0], v[1], em * 1.05, index * 7919 + 131),
    };
  });
}

/**
 * A loop drawn by hand round a vertex: a little out of round, starting
 * where the pencil went down and running past it before it lifts.
 */
export function pencilRing(cx: number, cy: number, r: number, seed: number) {
  const start = ((seed % 360) * Math.PI) / 180;
  const turn = Math.PI * 2 * 1.12;
  const steps = 28;
  const phase = (seed >>> 9) % 7;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = start + turn * t;
    const k = r * (1 + 0.07 * Math.sin(a * 2 + phase) + 0.1 * t);
    const x = cx + Math.cos(a) * k * 1.08;
    const y = cy + Math.sin(a) * k * 0.94;
    d += `${i === 0 ? "M" : "L"}${f1(x)} ${f1(y)}`;
  }
  return d;
}

/** The vertices on the plate, in drawing units. */
export function vertexPoints(model: ChamberModel): Pt[] {
  return model.vertices.map((v) => {
    const p = project(model.frame, v.x, v.y, 0);
    return [p[0], p[1]];
  });
}

/**
 * The plate as a drawing, from the same model and the same stepping the
 * live scene runs: every track at rest, projected from the centred camera.
 * It is the poster, the reduced-motion and no-WebGL plate, and the print.
 */
export function drawChamber(model: ChamberModel): Drawing {
  const { frame } = model;
  const buffer = new Float32Array(model.tracks.length * ROW_FLOATS);
  const field = restField();
  const tracks: DrawnTrack[] = [];
  const samples: Pt[] = [];
  model.tracks.forEach((spec, row) => {
    const n = integrate(spec, field, model.bounds, buffer, row);
    const base = row * ROW_FLOATS;
    const aux = base + POINTS * 4;
    const pts: Pt[] = [];
    let depth = 0;
    let ion = 0;
    for (let i = 0; i < n; i++) {
      const z = buffer[base + i * 4 + 2] ?? 0;
      const p = project(
        frame,
        buffer[base + i * 4] ?? 0,
        buffer[base + i * 4 + 1] ?? 0,
        z
      );
      pts.push([p[0], p[1]]);
      depth += z;
      ion += buffer[aux + i * 4] ?? 0;
    }
    if (pts.length < 2) return;
    if (spec.kind !== "fiducial") {
      for (let i = 0; i < pts.length; i += 3) {
        const p = pts[i];
        if (p) samples.push(p);
      }
    }
    tracks.push({
      d: pathOf(simplify(pts, 0.3)),
      row,
      kind: spec.kind,
      event: spec.event,
      depth: n ? depth / n / Math.max(Math.abs(frame.back), 1e-3) : 0,
      ion: n ? ion / n : 0,
    });
  });
  const vertices = vertexPoints(model);
  const w = frame.window;
  const c = project(frame, w.cx, w.cy, 0);
  const scale = frame.width / (2 * frame.halfW);
  return {
    width: frame.width,
    height: frame.height,
    tracks,
    labels: placeLabels(vertices, samples, frame),
    window: windowPath(frame),
    glow: { cx: c[0], cy: c[1], rx: w.hx * scale, ry: w.hy * scale },
  };
}

/**
 * Every bending track stepped again in `field` (the pointer's bend) and
 * drawn as the still draws it: the same stepping, projection and
 * simplification as `drawChamber`, so with a rest field it gives the same
 * paths. Writes each row's path into `out` (empty for a fiducial cross,
 * which never bends, or a track too short to draw); `buffer` is reused.
 */
export function stepPaths(
  model: ChamberModel,
  field: Field,
  buffer: Float32Array,
  out: string[]
): void {
  const { frame } = model;
  const at: Pt = [0, 0];
  model.tracks.forEach((spec, row) => {
    const n = integrate(spec, field, model.bounds, buffer, row);
    if (spec.kind === "fiducial" || n < 2) {
      out[row] = "";
      return;
    }
    const base = row * ROW_FLOATS;
    const pts: Pt[] = [];
    for (let i = 0; i < n; i++) {
      project(
        frame,
        buffer[base + i * 4] ?? 0,
        buffer[base + i * 4 + 1] ?? 0,
        buffer[base + i * 4 + 2] ?? 0,
        at
      );
      pts.push([at[0], at[1]]);
    }
    out[row] = pathOf(simplify(pts, 0.3));
  });
}

/**
 * One event alone, as a key mark: its beam coming in from the left and its
 * tracks at rest, from the same stepping, in a 40 x 40 box round the vertex.
 */
export function eventGlyph(event: ChamberEvent): string[] {
  const specs: TrackSpec[] = [];
  eventTracks(event, { x: 0, y: 0 }, FRAMES.wide, specs);
  const shown = specs.filter((s) => s.kind !== "delta");
  const buffer = new Float32Array(shown.length * ROW_FLOATS);
  const field = restField();
  const bounds = { hx: 1.6, hy: 1.6, hz: 1 };
  const scale = 24;
  const shift = -5;
  return shown.map((spec, row) => {
    const n = integrate(
      spec.kind === "beam" ? { ...spec, length: 1.2 } : spec,
      field,
      bounds,
      buffer,
      row
    );
    const pts: Pt[] = [];
    const base = row * ROW_FLOATS;
    for (let i = 0; i < n; i++) {
      pts.push([
        (buffer[base + i * 4] ?? 0) * scale + shift,
        -(buffer[base + i * 4 + 1] ?? 0) * scale,
      ]);
    }
    return pathOf(simplify(pts, 0.15));
  });
}

export type DepthBand = "back" | "far" | "mid" | "near" | "front";

/** Points a depth slice's run carries on past each end of its slice. */
const OVERLAP = 2;

/** One run of a track that lies within a slice of the chamber's depth. */
export type SliceRun = {
  d: string;
  kind: TrackKind;
  event: number;
  ion: number;
};

/**
 * The tracks cut by depth, for a table that turns: each charged track's
 * projected path split into runs, one per slice of the chamber's depth it
 * passes through (back glass to front), every run overlapping the next
 * by a couple of points so the track stays whole face on and turned. Turned, the slices part
 * and a spiral is seen to wind into the chamber, not lie on a plane. An
 * event's tracks are cut by depth from their own vertex, so they leave it
 * where its circle stands. Fiducials are left to their glass.
 */
export function depthSlices(
  model: ChamberModel,
  count: number
): { depth: number; runs: SliceRun[] }[] {
  const { frame } = model;
  const back = Math.max(Math.abs(frame.back), 1e-3);
  const slices: { depth: number; runs: SliceRun[] }[] = Array.from(
    { length: count },
    (_, k) => ({ depth: count === 1 ? 0 : (k / (count - 1)) * 2 - 1, runs: [] })
  );
  const buffer = new Float32Array(model.tracks.length * ROW_FLOATS);
  const field = restField();
  const sliceOf = (z: number) =>
    Math.min(count - 1, Math.max(0, Math.round(((z + 1) / 2) * (count - 1))));
  model.tracks.forEach((spec, row) => {
    const n = integrate(spec, field, model.bounds, buffer, row);
    if (spec.kind === "fiducial" || n < 2) return;
    const base = row * ROW_FLOATS;
    const aux = base + POINTS * 4;
    const z0 = spec.event >= 0 ? (buffer[base + 2] ?? 0) : 0;
    // Each run carries on OVERLAP points past either end of its slice, so turned
    // the neighbouring runs overlap at the step instead of leaving a gap.
    const pts: Pt[] = [];
    const ks: number[] = [];
    const ions: number[] = [];
    for (let i = 0; i < n; i++) {
      const z = buffer[base + i * 4 + 2] ?? 0;
      const p = project(
        frame,
        buffer[base + i * 4] ?? 0,
        buffer[base + i * 4 + 1] ?? 0,
        z
      );
      pts.push([p[0], p[1]]);
      ks.push(sliceOf((z - z0) / back));
      ions.push(buffer[aux + i * 4] ?? 0);
    }
    let start = 0;
    for (let i = 1; i <= n; i++) {
      if (i < n && ks[i] === ks[start]) continue;
      const from = Math.max(0, start - OVERLAP);
      const to = Math.min(n - 1, i - 1 + OVERLAP);
      const run = pts.slice(from, to + 1);
      let ion = 0;
      for (let j = start; j < i; j++) ion += ions[j] ?? 0;
      if (run.length >= 2)
        slices[ks[start] ?? 0]?.runs.push({
          d: pathOf(simplify(run, 0.3)),
          kind: spec.kind,
          event: spec.event,
          ion: ion / Math.max(1, i - start),
        });
      start = i;
    }
  });
  return slices;
}

/** The depth layers of the scanning table, back to front. */
export const DEPTH_BANDS: readonly DepthBand[] = [
  "back",
  "far",
  "mid",
  "near",
  "front",
];

/**
 * Which layer a drawn track lies in: the crosses on either glass, and the
 * passing beams in three bands of the liquid by their mean depth, so
 * tilting the table separates what is near from what is far. An event's
 * tracks stay in the middle with its vertex, so none comes away from it.
 */
export function depthBand(
  track: Pick<DrawnTrack, "kind" | "depth" | "event">
): DepthBand {
  if (track.kind === "fiducial") return track.depth < 0 ? "back" : "front";
  if (track.event >= 0) return "mid";
  if (track.depth < -0.18) return "far";
  if (track.depth > 0.18) return "near";
  return "mid";
}
