/**
 * Charged particles in a magnetic field along z. Each track is stepped from
 * its start: it turns at q B / p per unit of path, so it curls one way or
 * the other by its charge, and it loses momentum as it goes, so a slow one
 * winds down into a spiral. A dip angle carries it along the field, so a
 * tight spiral is a helix running into the depth of the chamber.
 *
 * The same stepping draws the poster and feeds the live scene, which runs
 * it again into a fixed buffer whenever the pointer bends the field.
 */

export const TRACK_KIND = {
  beam: 0,
  prong: 1,
  vee: 2,
  delta: 3,
  fiducial: 4,
} satisfies Record<string, number>;

export type TrackKind = keyof typeof TRACK_KIND;

export type TrackSpec = {
  kind: TrackKind;
  /** The event it belongs to, or -1 (passing beams, fiducials). */
  event: number;
  x: number;
  y: number;
  z: number;
  /** Heading in the plate's plane, radians. */
  angle: number;
  /** Angle out of the plane, along the field. */
  dip: number;
  /** Momentum, in units where a track of p = 1 turns on a radius of 1. */
  p: number;
  /** Charge: +1, -1, or 0 for a straight mark. */
  q: number;
  /** Momentum lost per unit of path. */
  loss: number;
  /** The longest it may run. */
  length: number;
  /**
   * Starts on another track instead (a delta ray knocked out of a beam):
   * that track's row and the point along it. -1 for none.
   */
  parent: number;
  at: number;
};

/** Points per track: fixed, so the live buffers never grow. */
export const POINTS = 128;
/** Floats per track in the packed buffer: xyzs, then ion and alive. */
export const ROW_FLOATS = POINTS * 8;
/** Momentum below which a particle has stopped. */
export const P_STOP = 0.012;
const MIN_STEP = 0.0025;

/**
 * The field, with the pointer's bend: `gain` multiplies it around (px, py)
 * on a gaussian of `sigma`. 0 is the field as it rests.
 */
export type Field = { gain: number; px: number; py: number; sigma: number };

export const restField = (): Field => ({ gain: 0, px: 0, py: 0, sigma: 0.6 });

export function fieldAt(f: Field, x: number, y: number): number {
  if (f.gain === 0) return 1;
  const dx = x - f.px;
  const dy = y - f.py;
  return 1 + f.gain * Math.exp(-(dx * dx + dy * dy) / (2 * f.sigma * f.sigma));
}

/** The chamber's sensitive volume: a track ends where it leaves it. */
export type Bounds = { hx: number; hy: number; hz: number };

/**
 * Steps one track into `out` at `row` (ROW_FLOATS each): POINTS points of
 * x, y, z and path length, then POINTS of ionisation and alive (1 or 0).
 * Points after the end repeat the last one, not alive. Allocates nothing.
 */
export function integrate(
  spec: TrackSpec,
  field: Field,
  bounds: Bounds,
  out: Float32Array,
  row: number
): number {
  const base = row * ROW_FLOATS;
  const aux = base + POINTS * 4;
  let x = spec.x;
  let y = spec.y;
  let z = spec.z;
  let angle = spec.angle;
  if (spec.parent >= 0) {
    const pb = spec.parent * ROW_FLOATS;
    const i = Math.min(Math.max(spec.at, 1), POINTS - 1);
    // Off a live point of the parent; a dead one falls back to its own start.
    if (out[pb + POINTS * 4 + i * 4 + 1] === 1) {
      x = out[pb + i * 4] ?? x;
      y = out[pb + i * 4 + 1] ?? y;
      z = out[pb + i * 4 + 2] ?? z;
      const hx = x - (out[pb + (i - 1) * 4] ?? x);
      const hy = y - (out[pb + (i - 1) * 4 + 1] ?? y);
      angle += Math.atan2(hy, hx);
    }
  }
  const cd = Math.cos(spec.dip);
  const sd = Math.sin(spec.dip);
  const straight = spec.q === 0;
  const fixedStep = spec.length / (POINTS - 1);
  let p = spec.p;
  let s = 0;
  let alive = true;
  let last = 0;
  for (let i = 0; i < POINTS; i++) {
    const o = base + i * 4;
    out[o] = x;
    out[o + 1] = y;
    out[o + 2] = z;
    out[o + 3] = s;
    const a = aux + i * 4;
    out[a] = straight ? 0 : Math.min(1, 0.06 / Math.max(p, 1e-3));
    out[a + 1] = alive ? 1 : 0;
    out[a + 2] = 0;
    out[a + 3] = 0;
    if (!alive) continue;
    last = i;
    if (i === POINTS - 1) break;
    const b = fieldAt(field, x, y);
    let step = fixedStep;
    if (!straight) {
      const radius = p / Math.max(b, 1e-3);
      step = Math.max(MIN_STEP, Math.min(fixedStep, radius * 0.24));
      angle += ((spec.q * b) / p) * step;
    }
    x += Math.cos(angle) * cd * step;
    y += Math.sin(angle) * cd * step;
    z += sd * step;
    s += step;
    if (!straight) p -= spec.loss * step;
    if (
      s >= spec.length ||
      p < P_STOP ||
      Math.abs(x) > bounds.hx ||
      Math.abs(y) > bounds.hy ||
      Math.abs(z) > bounds.hz
    ) {
      alive = false;
      // The last point is where it ends; later ones repeat it, not alive.
      const n = base + (i + 1) * 4;
      out[n] = x;
      out[n + 1] = y;
      out[n + 2] = z;
      out[n + 3] = s;
      out[aux + (i + 1) * 4] = out[a] ?? 0;
      out[aux + (i + 1) * 4 + 1] = 1;
      out[aux + (i + 1) * 4 + 2] = 0;
      out[aux + (i + 1) * 4 + 3] = 0;
      last = i + 1;
      for (let j = i + 2; j < POINTS; j++) {
        const q = base + j * 4;
        out[q] = x;
        out[q + 1] = y;
        out[q + 2] = z;
        out[q + 3] = s;
        const qa = aux + j * 4;
        out[qa] = 0;
        out[qa + 1] = 0;
        out[qa + 2] = 0;
        out[qa + 3] = 0;
      }
      break;
    }
  }
  return last + 1;
}
