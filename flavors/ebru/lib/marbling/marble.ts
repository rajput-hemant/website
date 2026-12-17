/**
 * Mathematical marbling, after Lu, Jaffer et al. ("Mathematical Marbling",
 * IEEE CG&A 2012) and Jaffer's notes on tine strokes. Every operation on
 * the bath is a map of the plane that preserves area (ink is never made or
 * lost, only pushed): a drop pushes everything outward from its centre, a
 * rake drags the size along its tines, a wave shears it, a stylus turned in
 * place makes a vortex.
 *
 * A sheet is drawn backwards: for each point of the paper, walk the
 * operations from the last to the first, undoing each one, until the point
 * lands inside a drop (that drop's ink is what the paper picked up there)
 * or runs out of operations (bare size: the paper shows). Every inverse
 * here is exact (or a converging fixed point for the serpentine rake), so
 * a plate is the same at any resolution, in the browser, on the server and
 * in the live bath's shader, which runs this same walk.
 *
 * Coordinates: the bath is 2 wide and 1 tall (x right, y down); a plate is
 * the middle square, a tall stage the middle 4:5.
 */

/** Ink index meaning "a drop of clear size" (suminagashi's rings). */
export const CLEAR = -1;
/** Ink index meaning "no ink here": the paper shows. */
export const BARE = -2;

/** Which way a rake moves: along x (tines lie across, horizontal) or along y. */
export type Axis = 0 | 1;

export type Op =
  /** A drop of ink `ink` (or clear size), centred at x, y, radius r. */
  | { kind: "drop"; x: number; y: number; r: number; ink: number }
  /**
   * A rake of parallel tines `pitch` apart (from `offset`), drawn along
   * `axis` by `z`: points near a tine travel z, falling off as e^(-d/λ).
   * `alternate` reverses every other tine: a stylus going and coming
   * (gel-git), or a chevron comb.
   */
  | {
      kind: "comb";
      axis: Axis;
      z: number;
      lambda: number;
      pitch: number;
      offset: number;
      alternate: boolean;
    }
  /** A wave: everything shifts along `axis` by amp·sin(2π·across/period + phase). */
  | { kind: "wave"; axis: Axis; amp: number; period: number; phase: number }
  /** A stylus turned in place: rotation by angle·e^(-h/λ) at distance h. */
  | { kind: "vortex"; x: number; y: number; angle: number; lambda: number }
  /**
   * A rake drawn along `axis` with a side-to-side swing: its tines follow
   * amp·sin(2π·along/period). The bouquet comb.
   */
  | {
      kind: "serpentine";
      axis: Axis;
      z: number;
      lambda: number;
      pitch: number;
      offset: number;
      amp: number;
      period: number;
    };

export const BATH_W = 2;
export const BATH_H = 1;

/** A point being walked back, reused so a walk allocates nothing. */
export type Walker = { x: number; y: number };

/** Displacement of a rake at `across`, from its two nearest tines. */
export function rakeAt(
  across: number,
  z: number,
  lambda: number,
  pitch: number,
  offset: number,
  alternate: boolean
): number {
  const u = (across - offset) / pitch;
  const k = Math.floor(u);
  const fr = u - k;
  const s0 = alternate && ((k % 2) + 2) % 2 === 1 ? -1 : 1;
  const s1 = alternate ? -s0 : s0;
  const d0 = fr * pitch;
  const d1 = (1 - fr) * pitch;
  return z * (s0 * Math.exp(-d0 / lambda) + s1 * Math.exp(-d1 / lambda));
}

/** Floats per packed operation (two RGBA texels in the live bath). */
export const OP_FLOATS = 8;

const TAU = Math.PI * 2;

/**
 * Undoes packed op `i` of `prog` at `amount` (0..1 of its full strength)
 * on `p` in place. Returns the ink the point lands in when the op is a
 * drop that holds it, else BARE (keep walking). The live bath's shader
 * runs the same code on the same packing.
 */
export function undo(
  prog: Float64Array | Float32Array,
  i: number,
  amount: number,
  p: Walker
): number {
  const o = i * OP_FLOATS;
  const kind = prog[o] ?? -1;
  const a = prog[o + 1] ?? 0;
  const b = prog[o + 2] ?? 0;
  const c = prog[o + 3] ?? 0;
  const d = prog[o + 4] ?? 0;
  if (kind === 0) {
    // A drop that has spread to a share of its area has radius r·√t.
    const r2 = c * c * amount;
    const dx = p.x - a;
    const dy = p.y - b;
    const d2 = dx * dx + dy * dy;
    if (d2 < r2) return d;
    const k = Math.sqrt(1 - r2 / d2);
    p.x = a + dx * k;
    p.y = b + dy * k;
    return BARE;
  }
  if (kind === 1) {
    const e = prog[o + 5] ?? 0;
    const alt = (prog[o + 6] ?? 0) > 0.5;
    if (a < 0.5) p.x -= rakeAt(p.y, b * amount, c, d, e, alt);
    else p.y -= rakeAt(p.x, b * amount, c, d, e, alt);
    return BARE;
  }
  if (kind === 2) {
    const tau = TAU / c;
    if (a < 0.5) p.x -= b * amount * Math.sin(p.y * tau + d);
    else p.y -= b * amount * Math.sin(p.x * tau + d);
    return BARE;
  }
  if (kind === 3) {
    const dx = p.x - a;
    const dy = p.y - b;
    const h = Math.sqrt(dx * dx + dy * dy);
    const t = -c * amount * Math.exp(-h / d);
    const cs = Math.cos(t);
    const sn = Math.sin(t);
    p.x = a + dx * cs - dy * sn;
    p.y = b + dx * sn + dy * cs;
    return BARE;
  }
  if (kind === 4) {
    // Along is moved by the rake, and the tines' swing depends on along:
    // a few fixed-point steps find where the point came from.
    const e = prog[o + 5] ?? 0;
    const amp = prog[o + 6] ?? 0;
    const tau = TAU / (prog[o + 7] ?? 1);
    const z = b * amount;
    if (a < 0.5) {
      const x = p.x;
      let xs = x;
      for (let k = 0; k < 8; k++) {
        xs = x - rakeAt(p.y - amp * Math.sin(xs * tau), z, c, d, e, false);
      }
      p.x = xs;
    } else {
      const y = p.y;
      let ys = y;
      for (let k = 0; k < 8; k++) {
        ys = y - rakeAt(p.x - amp * Math.sin(ys * tau), z, c, d, e, false);
      }
      p.y = ys;
    }
  }
  return BARE;
}

/** Packs a list of operations into one array, OP_FLOATS each. */
export function compile(ops: readonly Op[]): Float64Array {
  const out = new Float64Array(ops.length * OP_FLOATS);
  ops.forEach((op, i) => packOp(op, out, i));
  return out;
}

/**
 * The ink at (x, y) after the first `done` operations in full and the next
 * one at `partial` of its strength. BARE when the paper shows.
 */
export function inkAt(
  prog: Float64Array,
  x: number,
  y: number,
  p: Walker,
  done = prog.length / OP_FLOATS,
  partial = 0
): number {
  p.x = x;
  p.y = y;
  const count = prog.length / OP_FLOATS;
  const last = Math.min(done, count);
  if (partial > 0 && last < count) {
    const hit = undo(prog, last, partial, p);
    if (hit !== BARE) return hit;
  }
  for (let i = last - 1; i >= 0; i--) {
    const hit = undo(prog, i, 1, p);
    if (hit !== BARE) return hit;
  }
  return BARE;
}

/**
 * Applies `op` forward to a point (used for outlines and tests): the exact
 * inverse of `undo` for drops, rakes, waves and vortices.
 */
export function apply(op: Op, p: Walker) {
  switch (op.kind) {
    case "drop": {
      const dx = p.x - op.x;
      const dy = p.y - op.y;
      const d2 = dx * dx + dy * dy;
      if (d2 === 0) return;
      const k = Math.sqrt(1 + (op.r * op.r) / d2);
      p.x = op.x + dx * k;
      p.y = op.y + dy * k;
      return;
    }
    case "comb":
      if (op.axis === 0)
        p.x += rakeAt(p.y, op.z, op.lambda, op.pitch, op.offset, op.alternate);
      else
        p.y += rakeAt(p.x, op.z, op.lambda, op.pitch, op.offset, op.alternate);
      return;
    case "wave": {
      const tau = (Math.PI * 2) / op.period;
      if (op.axis === 0) p.x += op.amp * Math.sin(p.y * tau + op.phase);
      else p.y += op.amp * Math.sin(p.x * tau + op.phase);
      return;
    }
    case "vortex": {
      const dx = p.x - op.x;
      const dy = p.y - op.y;
      const h = Math.sqrt(dx * dx + dy * dy);
      const a = op.angle * Math.exp(-h / op.lambda);
      const c = Math.cos(a);
      const s = Math.sin(a);
      p.x = op.x + dx * c - dy * s;
      p.y = op.y + dx * s + dy * c;
      return;
    }
    case "serpentine": {
      const tau = (Math.PI * 2) / op.period;
      if (op.axis === 0) {
        const across = p.y - op.amp * Math.sin(p.x * tau);
        p.x += rakeAt(across, op.z, op.lambda, op.pitch, op.offset, false);
      } else {
        const across = p.x - op.amp * Math.sin(p.y * tau);
        p.y += rakeAt(across, op.z, op.lambda, op.pitch, op.offset, false);
      }
      return;
    }
  }
}

const KIND = {
  drop: 0,
  comb: 1,
  wave: 2,
  vortex: 3,
  serpentine: 4,
} satisfies Record<Op["kind"], number>;

/** Writes op `i` into `out`, OP_FLOATS floats per op. */
export function packOp(op: Op, out: Float64Array | Float32Array, i: number) {
  const o = i * OP_FLOATS;
  out.fill(0, o, o + OP_FLOATS);
  out[o] = KIND[op.kind];
  switch (op.kind) {
    case "drop":
      out[o + 1] = op.x;
      out[o + 2] = op.y;
      out[o + 3] = op.r;
      out[o + 4] = op.ink;
      return;
    case "comb":
      out[o + 1] = op.axis;
      out[o + 2] = op.z;
      out[o + 3] = op.lambda;
      out[o + 4] = op.pitch;
      out[o + 5] = op.offset;
      out[o + 6] = op.alternate ? 1 : 0;
      return;
    case "wave":
      out[o + 1] = op.axis;
      out[o + 2] = op.amp;
      out[o + 3] = op.period;
      out[o + 4] = op.phase;
      return;
    case "vortex":
      out[o + 1] = op.x;
      out[o + 2] = op.y;
      out[o + 3] = op.angle;
      out[o + 4] = op.lambda;
      return;
    case "serpentine":
      out[o + 1] = op.axis;
      out[o + 2] = op.z;
      out[o + 3] = op.lambda;
      out[o + 4] = op.pitch;
      out[o + 5] = op.offset;
      out[o + 6] = op.amp;
      out[o + 7] = op.period;
      return;
  }
}
