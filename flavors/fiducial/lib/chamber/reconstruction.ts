import type { ChamberEvent } from "./events";
import { FRAMES } from "./frame";
import { eventTracks } from "./model";
import {
  farthestPoint,
  spreadTips,
  TIP_GAP,
  tipOf,
  viewPath,
  viewPoint,
  type Fit,
  type TrackPoints,
} from "./recon-view";
import {
  integrate,
  P_STOP,
  restField,
  ROW_FLOATS,
  type Field,
  type TrackSpec,
} from "./tracks";

/**
 * One event reconstructed on the measuring table: enlarged, seen from the
 * chamber's cameras, every charged track measured. The detail page reads a
 * project through it: each track is a part of the story, and a featured
 * project's V carries what came out of it.
 *
 * Units, so the readings look like a scanner's: one chamber unit is a
 * metre and the field is 1.5 T, so a track of momentum p (in the model's
 * units, where p = 1 turns on a radius of 1) reads 0.3 x 1.5 x p GeV/c.
 * They are the edition's encoding of the project, never facts about it.
 */
export const FIELD_TESLA = 1.5;
export const MEV_PER_UNIT = 300 * FIELD_TESLA;

export type ViewId = "1" | "3";

/** The stereo pair: the outer cameras, left and right along the base. */
export const VIEWS: readonly { id: ViewId; name: string; cx: number }[] = [
  { id: "1", name: "View 1", cx: -1.4 },
  { id: "3", name: "View 3", cx: 1.4 },
];

/**
 * How far the reader may slide the camera along the base, either way: far
 * enough that tracks by the back and front glass part by 40 to 60 px.
 */
export const CAMERA_REACH = 2.4;

export type MeasuredTrack = {
  /** Stable and unique within the event: `track-1`, `v-plus`. */
  id: string;
  /** As the scanner numbers it: "1" to "6", "V+" and "V-". */
  label: string;
  kind: "prong" | "vee";
  charge: 1 | -1;
  /** At the vertex: MeV/c. */
  momentum: number;
  /** Radius of curvature at the vertex: metres. */
  radius: number;
  /** Out of the plate's plane, degrees. */
  dip: number;
  /** Path length until it stops or leaves: metres. */
  length: number;
  /** It came to rest inside the chamber. */
  stops: boolean;
  /** Mean depth: -1 by the back glass to 1 by the front. */
  depth: number;
  /** Its points in the chamber, for drawing from any camera. */
  points: TrackPoints;
};

/** A drawing from one camera, in the reconstruction's own units. */
export type ReconstructionView = {
  beam: string;
  /** The measured tracks, in the order of `tracks`; `tip` is spread clear of the others. */
  tracks: { d: string; tip: [number, number]; end: [number, number] }[];
  /** Delta rays: drawn, not measured. */
  marks: string[];
};

export type Reconstruction = {
  width: number;
  height: number;
  fit: Fit;
  tracks: MeasuredTrack[];
  beam: TrackPoints;
  marks: TrackPoints[];
  /** Where the neutral decayed, when there is a V. */
  decay: [number, number, number] | null;
  /** From the middle camera, and the stereo pair. */
  centre: ReconstructionView;
  stereo: Record<ViewId, ReconstructionView>;
};

export const RECON_WIDTH = 1000;
export const RECON_HEIGHT = 640;
const PAD = 72;
/** How much of the beam comes into the frame before the vertex. */
const BEAM_IN = 1.1;

const round = (n: number, step: number) => Math.round(n / step) * step;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Splits `count` sections over `prongs` tracks in reading order: one each
 * while there are tracks enough, then in runs, so the story is never
 * reordered by the tracks it is read along.
 */
export function sectionTracks(count: number, prongs: number): number[] {
  const n = Math.max(1, Math.floor(prongs));
  const c = Math.max(0, Math.floor(count));
  return Array.from({ length: c }, (_, i) =>
    c <= n ? i : Math.floor((i * n) / c)
  );
}

/** The tools each prong carries: the stack dealt out round the tracks. */
export function trackTools(
  stack: readonly string[],
  prongs: number
): string[][] {
  const n = Math.max(1, Math.floor(prongs));
  const out: string[][] = Array.from({ length: n }, () => []);
  stack.forEach((tool, i) => {
    out[i % n]?.push(tool);
  });
  return out;
}

/** Momentum as a scanner writes it: MeV/c to 5, or GeV/c past 1000. */
export function formatMomentum(mev: number): string {
  if (mev >= 1000) return `${(mev / 1000).toFixed(2)} GeV/c`;
  return `${round(mev, 5).toFixed(0)} MeV/c`;
}

/** Every other point and the last: enough to draw, half to send. */
function thin(buffer: Float32Array, row: number, n: number): number[] {
  const out: number[] = [];
  const base = row * ROW_FLOATS;
  for (let i = 0; i < n; i++) {
    if (i % 2 === 1 && i !== n - 1) continue;
    const o = base + i * 4;
    out.push(
      r3(buffer[o] ?? 0),
      r3(buffer[o + 1] ?? 0),
      r3(buffer[o + 2] ?? 0)
    );
  }
  return out;
}

function drawView(
  r: Pick<Reconstruction, "width" | "height" | "fit" | "beam" | "marks">,
  tracks: readonly TrackPoints[],
  cx: number
): ReconstructionView {
  const tips: number[] = [];
  const ends: [number, number][] = [];
  for (const points of tracks) {
    const [x, y] = tipOf(r.fit, cx, points, r.width, r.height);
    tips.push(x, y);
    const j = farthestPoint(points) * 3;
    const e = viewPoint(
      r.fit,
      cx,
      points[j] ?? 0,
      points[j + 1] ?? 0,
      points[j + 2] ?? 0
    );
    ends.push([Math.round(e[0] * 10) / 10, Math.round(e[1] * 10) / 10]);
  }
  spreadTips(tips, TIP_GAP, r.width, r.height);
  return {
    beam: viewPath(r.fit, cx, r.beam),
    tracks: tracks.map((points, i) => ({
      d: viewPath(r.fit, cx, points),
      tip: [tips[i * 2] ?? 0, tips[i * 2 + 1] ?? 0],
      end: ends[i] ?? [0, 0],
    })),
    marks: r.marks.map((points) => viewPath(r.fit, cx, points)),
  };
}

/**
 * Steps every track of the event from a vertex at the origin, measures the
 * charged ones and fits them, from every camera the reader can take, into
 * one frame.
 */
/** The event's tracks as the reconstruction steps them, in a field. */
function stepEvent(event: ChamberEvent, field: Field) {
  const specs: TrackSpec[] = [];
  eventTracks(event, { x: 0, y: 0 }, FRAMES.wide, specs);
  const shown = specs.map((s) =>
    s.kind === "beam" ? { ...s, length: BEAM_IN } : s
  );
  const bounds = { hx: 4, hy: 4, hz: 1 };
  const buffer = new Float32Array(shown.length * ROW_FLOATS);
  const counts = shown.map((spec, row) =>
    integrate(spec, field, bounds, buffer, row)
  );
  return { shown, buffer, counts };
}

/**
 * The event stepped again in a bent field (the pointer's, on the live
 * reconstruction): the measured tracks' points in `reconstruct`'s order,
 * then the beam and the delta rays, for the same fit. At rest it gives
 * exactly `reconstruct`'s points.
 */
export function restep(
  event: ChamberEvent,
  field: Field
): { tracks: number[][]; beam: number[]; marks: number[][] } {
  const { shown, buffer, counts } = stepEvent(event, field);
  const tracks: number[][] = [];
  const marks: number[][] = [];
  let beam: number[] = [];
  shown.forEach((spec, row) => {
    const n = counts[row] ?? 0;
    if (spec.kind === "prong" || spec.kind === "vee")
      tracks.push(thin(buffer, row, n));
    else if (spec.kind === "delta") marks.push(thin(buffer, row, n));
    else if (spec.kind === "beam" && beam.length === 0)
      beam = thin(buffer, row, n);
  });
  return { tracks, beam, marks };
}

export function reconstruct(event: ChamberEvent): Reconstruction {
  const { shown, buffer, counts } = stepEvent(event, restField());

  // One fit for every camera along the base, so sliding it shows depth only.
  let x0 = -0.35;
  let x1 = 0.1;
  let y0 = -0.1;
  let y1 = 0.1;
  const unit: Fit = { ox: 0, oy: 0, scale: 1 };
  const p: [number, number] = [0, 0];
  shown.forEach((spec, row) => {
    if (spec.kind === "beam" || spec.kind === "delta") return;
    for (let i = 0; i < (counts[row] ?? 0); i++) {
      const o = row * ROW_FLOATS + i * 4;
      for (const cx of [-CAMERA_REACH, 0, CAMERA_REACH]) {
        viewPoint(
          unit,
          cx,
          buffer[o] ?? 0,
          buffer[o + 1] ?? 0,
          buffer[o + 2] ?? 0,
          p
        );
        x0 = Math.min(x0, p[0]);
        x1 = Math.max(x1, p[0]);
        // The unit fit flips y: undo it to measure up and down.
        y0 = Math.min(y0, -p[1]);
        y1 = Math.max(y1, -p[1]);
      }
    }
  });
  const scale = Math.min(
    (RECON_WIDTH - PAD * 2) / (x1 - x0),
    (RECON_HEIGHT - PAD * 2) / (y1 - y0)
  );
  const fit: Fit = {
    ox: RECON_WIDTH / 2 - ((x0 + x1) / 2) * scale,
    oy: RECON_HEIGHT / 2 + ((y0 + y1) / 2) * scale,
    scale,
  };

  const tracks: MeasuredTrack[] = [];
  let prong = 0;
  let decay: Reconstruction["decay"] = null;
  shown.forEach((spec, row) => {
    if (spec.kind !== "prong" && spec.kind !== "vee") return;
    const n = counts[row] ?? 0;
    const base = row * ROW_FLOATS;
    const length = buffer[base + Math.max(0, n - 1) * 4 + 3] ?? 0;
    let depth = 0;
    for (let i = 0; i < n; i++) depth += buffer[base + i * 4 + 2] ?? 0;
    const charge = spec.q < 0 ? -1 : 1;
    const vee = spec.kind === "vee";
    if (vee) decay = [spec.x, spec.y, spec.z];
    const label = vee ? (charge > 0 ? "V+" : "V-") : String(++prong);
    tracks.push({
      id: vee ? (charge > 0 ? "v-plus" : "v-minus") : `track-${label}`,
      label,
      kind: spec.kind,
      charge,
      momentum: spec.p * MEV_PER_UNIT,
      radius: spec.p,
      dip: (spec.dip * 180) / Math.PI,
      length,
      // Stopped inside: its momentum ran out before its length did.
      stops: spec.p - spec.loss * length <= P_STOP + 1e-3,
      depth: n ? depth / n / 0.62 : 0,
      points: thin(buffer, row, n),
    });
  });

  const beamRow = shown.findIndex((s) => s.kind === "beam");
  const base = {
    width: RECON_WIDTH,
    height: RECON_HEIGHT,
    fit,
    beam: beamRow >= 0 ? thin(buffer, beamRow, counts[beamRow] ?? 0) : [],
    marks: shown.flatMap((s, row) =>
      s.kind === "delta" ? [thin(buffer, row, counts[row] ?? 0)] : []
    ),
  };
  const points = tracks.map((t) => t.points);
  return {
    ...base,
    tracks,
    decay,
    centre: drawView(base, points, 0),
    stereo: {
      "1": drawView(base, points, VIEWS[0]?.cx ?? -1.4),
      "3": drawView(base, points, VIEWS[1]?.cx ?? 1.4),
    },
  };
}
