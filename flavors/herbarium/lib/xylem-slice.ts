import { createStore } from "zustand/vanilla";

import { xylem, type Xylem, type XylemStation } from "./xylem";

/**
 * The xylarium disc as the live scene draws it: a real slice of wood lit
 * by the raking lamp, turned under the same needle as the drawn disc. The
 * page hands the scene its stations as a board (only their months, which
 * is all the wood is grown from), and the turn through `xylemStore`.
 */

const SLICE = "xylem";

/** The board that asks the scene for the slice of these stations in month `now`. */
export function sliceBoard(
  stations: readonly Pick<XylemStation, "start" | "end">[],
  now: number
): string {
  const parts = stations.map((s) => `${s.start}~${s.end ?? "-"}`);
  return [SLICE, String(now), ...parts].join("|");
}

export const isSliceBoard = (board: string | null): board is string =>
  board?.startsWith(`${SLICE}|`) ?? false;

/** The disc a slice board was made from; null if it does not decode. */
export function decodeSlice(board: string): Xylem | null {
  if (!isSliceBoard(board)) return null;
  const [, nowPart, ...parts] = board.split("|");
  const now = Number(nowPart);
  if (!Number.isInteger(now)) return null;
  const stations: XylemStation[] = [];
  for (const [i, part] of parts.entries()) {
    const [a, b] = part.split("~");
    const start = Number(a);
    const end = b === "-" ? null : Number(b);
    if (!Number.isInteger(start) || (end !== null && !Number.isInteger(end))) {
      return null;
    }
    stations.push({ id: `s${i}`, company: "", title: "", start, end });
  }
  const disc = xylem(stations, now);
  return disc.wedges.length > 0 ? disc : null;
}

/** Texels along the slice's radius in its ring profile. */
export const PROFILE = 2048;

/**
 * The wood's grain along a radius, pith (texel 0) to bark (the last), as
 * RGBA bytes: R how far into a ring's latewood (dark, dense wood at each
 * ring's outer edge), G a year line (each January's ring edge), B the
 * height the saw left (latewood stands a hair proud of the softer
 * earlywood, which is how raking light finds the rings), A the pith.
 */
export function ringProfile(disc: Xylem, size = PROFILE): Uint8Array {
  const out = new Uint8Array(size * 4);
  let k = 0;
  const rings = disc.rings;
  for (let i = 0; i < size; i++) {
    const r = (i + 0.5) / size;
    const o = i * 4;
    if (r < disc.pith) {
      out[o + 3] = 255;
      out[o + 2] = 40;
      continue;
    }
    while (k < rings.length - 1 && (rings[k]?.outer ?? 1) < r) k += 1;
    const ring = rings[k];
    if (!ring) continue;
    const span = Math.max(1e-6, ring.outer - ring.inner);
    const t = Math.min(1, Math.max(0, (r - ring.inner) / span));
    // Earlywood for the first two thirds of a ring, then latewood darkening to its edge.
    const late = t < 0.62 ? 0 : ((t - 0.62) / 0.38) ** 1.6;
    out[o] = Math.round(late * 255);
    // A year line as wide as the drawing's (a third of the ring, plus its
    // stroke's half width of 0.0035 of the radius), so the two read alike.
    out[o + 1] = ring.annual && t > 0.66 - 0.0035 / span ? 255 : 0;
    out[o + 2] = Math.round((0.35 + 0.65 * late) * 255);
  }
  return out;
}

/** The turn the page asks of the slice, in degrees clockwise, as the drawn disc's `--turn`. */
export type SliceTurn = {
  turn: number;
  /** Under the hand: no easing, the wood follows the pointer. */
  dragging: boolean;
  /** The wedge under the needle. */
  current: number;
};

export const xylemStore = createStore<SliceTurn>()(() => ({
  turn: 0,
  dragging: false,
  current: 0,
}));

/**
 * The drawn disc's CSS easing, `cubic-bezier(0.22, 1, 0.36, 1)`, at `x`
 * (0 to 1), so the lit slice turns in step with the needle's numbers.
 */
export function turnEase(x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const x1 = 0.22;
  const y1 = 1;
  const x2 = 0.36;
  const y2 = 1;
  const bx = (t: number) =>
    3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
  const dbx = (t: number) =>
    3 * x1 * (1 - t) ** 2 + 6 * (x2 - x1) * t * (1 - t) + 3 * (1 - x2) * t * t;
  let t = x;
  for (let i = 0; i < 8; i++) {
    const d = dbx(t);
    if (Math.abs(d) < 1e-6) break;
    t = Math.min(1, Math.max(0, t - (bx(t) - x) / d));
  }
  return 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
}

/** How long the drawn disc's turn takes, in seconds. */
export const TURN_S = 0.9;
