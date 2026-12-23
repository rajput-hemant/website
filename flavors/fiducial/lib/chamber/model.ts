import {
  chamberEvents,
  plausibleYear,
  type ChamberEvent,
  type EventSource,
} from "./events";
import { frameFor, FRAMES, type Frame, type Shape } from "./frame";
import { hashString, sequence } from "./hash";
import { placeVertices, type Vertex } from "./layout";
import { POINTS, type Bounds, type TrackSpec } from "./tracks";

export type ChamberModel = {
  frame: Frame;
  /** Every event, in catalogue order. */
  events: ChamberEvent[];
  vertices: Vertex[];
  /** Every track on the plate, parents before the tracks they start on. */
  tracks: TrackSpec[];
  bounds: Bounds;
  /** The film's numbers, from the collection: same plate, same numbers. */
  roll: number;
  picture: number;
};

/** Beam momentum: stiff enough to cross the plate in a long, faint arc. */
const BEAM_P = 38;

const spec = (s: Partial<TrackSpec> & Pick<TrackSpec, "kind">): TrackSpec => ({
  event: -1,
  x: 0,
  y: 0,
  z: 0,
  angle: 0,
  dip: 0,
  p: 1,
  q: 0,
  loss: 0,
  length: 1,
  parent: -1,
  at: 0,
  ...s,
});

const between = (rand: () => number, a: number, b: number) =>
  a + (b - a) * rand();

function shuffle<T>(items: T[], rand: () => number): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const a = items[i];
    const b = items[j];
    if (a === undefined || b === undefined) continue;
    items[i] = b;
    items[j] = a;
  }
  return items;
}

/**
 * Momentum, loss, spread and reach for each regime, and how many of its
 * tracks are slow electrons that wind down into tight spirals.
 */
const REGIME = {
  fast: {
    p: [1.6, 5],
    loss: [0.02, 0.06],
    spread: 0.42,
    length: 2.6,
    curls: 0,
  },
  stopping: {
    p: [0.7, 1.8],
    loss: [0.04, 0.1],
    spread: 0.8,
    length: 1.15,
    curls: 0,
  },
  steady: {
    p: [0.55, 1.5],
    loss: [0.05, 0.12],
    spread: 0.85,
    length: 1.05,
    curls: 1,
  },
  spent: {
    p: [0.3, 0.75],
    loss: [0.08, 0.16],
    spread: 1.25,
    length: 0.8,
    curls: 2,
  },
} satisfies Record<
  ChamberEvent["regime"],
  {
    p: [number, number];
    loss: [number, number];
    spread: number;
    length: number;
    curls: number;
  }
>;

export function eventTracks(
  e: ChamberEvent,
  v: Vertex,
  frame: Frame,
  tracks: TrackSpec[]
) {
  const rand = sequence(e.seed);
  const r = REGIME[e.regime];
  // The beam comes in from the left; traced back from the vertex, so it
  // always meets it exactly, whatever the field does upstream.
  const beamRow = tracks.length;
  tracks.push(
    spec({
      kind: "beam",
      event: e.index,
      x: v.x,
      y: v.y,
      angle: Math.PI + between(rand, -0.03, 0.03),
      p: BEAM_P,
      q: -1,
      length: frame.halfW * 2.4,
    })
  );
  // Charge is kept: a positive beam on a proton leaves two more positives.
  const charges = shuffle(
    Array.from({ length: e.prongs }, (_, i) => (i < e.prongs / 2 + 1 ? 1 : -1)),
    rand
  );
  const stopper = e.regime === "stopping" ? Math.floor(rand() * e.prongs) : -1;
  // The negative tracks that are slow electrons, spiralling.
  let curls = r.curls;
  charges.forEach((q, i) => {
    const t = e.prongs === 1 ? 0 : i / (e.prongs - 1) - 0.5;
    const angle = t * 2 * r.spread + between(rand, -0.15, 0.15);
    const stops = i === stopper;
    const curl = !stops && q < 0 && curls > 0;
    if (curl) curls--;
    const p = curl ? between(rand, 0.09, 0.15) : between(rand, r.p[0], r.p[1]);
    tracks.push(
      spec({
        kind: "prong",
        event: e.index,
        x: v.x,
        y: v.y,
        angle,
        dip: curl ? between(rand, -0.07, 0.07) : between(rand, -0.2, 0.2),
        p,
        q,
        loss: stops
          ? p / between(rand, 0.14, 0.28)
          : curl
            ? between(rand, 0.045, 0.065)
            : between(rand, r.loss[0], r.loss[1]),
        length: stops ? 1 : curl ? 4 : r.length * between(rand, 0.7, 1.25),
      })
    );
  });
  if (e.vee) {
    // A neutral leaves no track; it decays a little way off into a V.
    const angle = between(rand, -0.5, 0.5);
    const flight = between(rand, 0.16, 0.3);
    const dx = v.x + Math.cos(angle) * flight;
    const dy = v.y + Math.sin(angle) * flight;
    const open = between(rand, 0.18, 0.34);
    for (const q of [1, -1]) {
      tracks.push(
        spec({
          kind: "vee",
          event: e.index,
          x: dx,
          y: dy,
          angle: angle + q * open,
          dip: between(rand, -0.1, 0.1),
          p: between(rand, 0.5, 1.2),
          q,
          loss: between(rand, 0.05, 0.12),
          length: between(rand, 0.5, 0.9),
        })
      );
    }
  }
  // A delta ray: an electron knocked out of the beam, curling at once.
  const deltas = rand() < 0.6 ? 1 : 0;
  for (let d = 0; d < deltas; d++) {
    tracks.push(
      spec({
        kind: "delta",
        event: e.index,
        x: v.x,
        y: v.y,
        angle: between(rand, 0.9, 1.6) * (rand() < 0.5 ? -1 : 1),
        p: between(rand, 0.018, 0.04),
        q: -1,
        loss: between(rand, 0.11, 0.16),
        length: 0.6,
        parent: beamRow,
        at: 12 + Math.floor(rand() * 40),
      })
    );
  }
}

/** Beams that cross without interacting, and their delta rays. */
function passingBeams(seed: number, frame: Frame, tracks: TrackSpec[]) {
  const rand = sequence(seed ^ 0x2c1b3c6d);
  const count = frame.shape === "wide" ? 7 : 6;
  const { window: w } = frame;
  for (let i = 0; i < count; i++) {
    const y =
      w.cy - w.hy * 0.92 + ((i + 0.2 + rand() * 0.6) / count) * w.hy * 1.84;
    const row = tracks.length;
    tracks.push(
      spec({
        kind: "beam",
        x: -frame.halfW * 1.15,
        y,
        angle: between(rand, -0.02, 0.02),
        dip: between(rand, -0.04, 0.04),
        p: BEAM_P,
        q: 1,
        length: frame.halfW * 2.4,
      })
    );
    if (rand() < 0.7) {
      tracks.push(
        spec({
          kind: "delta",
          x: 0,
          y,
          angle: between(rand, 0.9, 1.5) * (rand() < 0.5 ? -1 : 1),
          p: between(rand, 0.018, 0.04),
          q: -1,
          loss: between(rand, 0.11, 0.16),
          length: 0.6,
          parent: row,
          at: 20 + Math.floor(rand() * (POINTS - 40)),
        })
      );
    }
  }
}

/** Fiducial crosses, etched on the front glass and again on the back. */
export function fiducials(frame: Frame): { x: number; y: number }[] {
  const { window: w } = frame;
  const cols = frame.shape === "wide" ? 4 : 2;
  const rows = frame.shape === "wide" ? 2 : 3;
  const out: { x: number; y: number }[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      out.push({
        x: w.cx - w.hx * 0.78 + ((w.hx * 1.56) / (cols - 1)) * i,
        y: w.cy + w.hy * 0.7 - ((w.hy * 1.4) / (rows - 1)) * j,
      });
    }
  }
  return out;
}

/** Arm of a fiducial cross, chamber units. */
export const CROSS = 0.035;

function crossTracks(frame: Frame, tracks: TrackSpec[]) {
  for (const z of [frame.back, frame.front]) {
    for (const c of fiducials(frame)) {
      tracks.push(
        spec({
          kind: "fiducial",
          x: c.x - CROSS,
          y: c.y,
          z,
          length: CROSS * 2,
        }),
        spec({
          kind: "fiducial",
          x: c.x,
          y: c.y - CROSS,
          z,
          angle: Math.PI / 2,
          length: CROSS * 2,
        })
      );
    }
  }
}

/**
 * The film's numbers for a collection: the same projects always come back
 * on the same roll and frame, wherever the numbers are printed.
 */
export function filmNumbers(sources: readonly Pick<EventSource, "slug">[]): {
  roll: number;
  picture: number;
} {
  const seed = hashString(sources.map((s) => s.slug).join("|"));
  return { roll: 20 + (seed % 60), picture: 1000 + ((seed >>> 8) % 8000) };
}

/** Everything the poster, the labels and the scene share, from the data. */
export function chamberModel(
  sources: readonly EventSource[],
  shape: Shape
): ChamberModel {
  const frame = FRAMES[shape];
  const events = chamberEvents(sources);
  const vertices = placeVertices(events, frame);
  const seed = hashString(sources.map((s) => s.slug).join("|"));
  const tracks: TrackSpec[] = [];
  passingBeams(seed, frame, tracks);
  events.forEach((e, i) => {
    const v = vertices[i];
    if (v) eventTracks(e, v, frame, tracks);
  });
  crossTracks(frame, tracks);
  return {
    frame,
    events,
    vertices,
    tracks,
    bounds: { hx: frame.halfW * 1.2, hy: frame.halfH * 1.2, hz: 0.56 },
    ...filmNumbers(sources),
  };
}

export const modelForAspect = (
  sources: readonly EventSource[],
  aspect: number
): ChamberModel => chamberModel(sources, frameFor(aspect).shape);

/**
 * What a page tells the scene (`data-scene-board`): every event's source
 * in catalogue order, and the one this page is about (-1 for none).
 */
export type Board = { sources: EventSource[]; focus: number };

type Row = [string, string, number | null, number, number];

export function encodeBoard(
  sources: readonly EventSource[],
  focus = -1,
  /** `recon`: the page shows the focused event alone, reconstructed. */
  mode: "plate" | "recon" = "plate"
): string {
  const rows: Row[] = sources.map((s) => [
    s.slug,
    s.status,
    plausibleYear(s.year),
    s.stack,
    s.featured ? 1 : 0,
  ]);
  return JSON.stringify(
    mode === "recon" ? { s: rows, f: focus, m: "recon" } : { s: rows, f: focus }
  );
}

/** Whether a board asks for the reconstruction rather than the plate. */
export function isReconBoard(board: string | null): boolean {
  if (!board) return false;
  try {
    const parsed: unknown = JSON.parse(board);
    return (
      typeof parsed === "object" &&
      parsed !== null &&
      Reflect.get(parsed, "m") === "recon"
    );
  } catch {
    return false;
  }
}

const isRow = (row: unknown): row is Row =>
  Array.isArray(row) &&
  row.length === 5 &&
  typeof row[0] === "string" &&
  typeof row[1] === "string" &&
  (row[2] === null || typeof row[2] === "number") &&
  typeof row[3] === "number" &&
  typeof row[4] === "number";

const EMPTY: Board = { sources: [], focus: -1 };

/** Reads a board back; anything malformed reads as an empty chamber. */
export function decodeBoard(board: string | null): Board {
  if (!board) return EMPTY;
  let parsed: unknown;
  try {
    parsed = JSON.parse(board);
  } catch {
    return EMPTY;
  }
  if (typeof parsed !== "object" || parsed === null) return EMPTY;
  const rows: unknown = Reflect.get(parsed, "s");
  const focus: unknown = Reflect.get(parsed, "f");
  const sources = Array.isArray(rows)
    ? rows.filter(isRow).map(([slug, status, year, stack, featured]) => ({
        slug,
        name: "",
        status,
        year,
        stack,
        featured: featured === 1,
      }))
    : [];
  return {
    sources,
    focus:
      typeof focus === "number" &&
      Number.isInteger(focus) &&
      focus >= 0 &&
      focus < sources.length
        ? focus
        : -1,
  };
}

/** The scene item an event answers to: `event:<index>`. */
export const eventItem = (index: number) => `event:${index}`;

export function itemEvent(item: string | null): number {
  if (!item?.startsWith("event:")) return -1;
  const n = Number(item.slice(6));
  return Number.isInteger(n) && n >= 0 ? n : -1;
}

/** Two-digit figures, as the scanners numbered events on a frame. */
export const figureOf = (index: number) => String(index + 1).padStart(2, "0");
