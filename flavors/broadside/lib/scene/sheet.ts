/**
 * The paper's bend, as plain numbers: where a point of a flat sheet goes
 * once the foot is curled, the whole sheet twisted and a ruffle runs across
 * it. The 3D scene calls this per vertex and the unit tests call it directly,
 * so the maths has no three.js in it.
 */

/** The sheet's size in world units: a 3:4 portrait. */
export const SHEET_W = 1;
export const SHEET_H = 4 / 3;

export type Bend = {
  /** 1 over the roll's radius; positive curls the foot toward the viewer. */
  curl: number;
  /** Twist about the vertical axis, radians per unit of height. */
  twist: number;
  /** Ruffle amplitude, world units. */
  ruffle: number;
  /** Ruffle phase, radians. */
  phase: number;
};

export const FLAT: Bend = { curl: 0, twist: 0, ruffle: 0, phase: 0 };

export type Point = readonly [x: number, y: number, z: number];

/**
 * `x` and `y` are the flat sheet's coordinates (origin at its centre, y up).
 * The head stays put; below the middle the paper bends round a horizontal
 * axis, so a curl lifts the foot toward the viewer.
 */
export function bendPoint(x: number, y: number, bend: Bend): Point {
  const out: [number, number, number] = [0, 0, 0];
  bendInto(x, y, bend, out);
  return out;
}

/**
 * {@link bendPoint} written into `out`, so the scene can bend every vertex
 * each frame without allocating.
 */
export function bendInto(
  x: number,
  y: number,
  bend: Bend,
  out: [number, number, number]
) {
  const pivot = SHEET_H * 0.12;
  let by = y;
  let bz = 0;
  const s = y - pivot;
  if (s < 0 && Math.abs(bend.curl) > 1e-4) {
    const theta = s * bend.curl;
    by = pivot + Math.sin(theta) / bend.curl;
    bz = (1 - Math.cos(theta)) / bend.curl;
  }
  if (bend.ruffle !== 0) {
    const along = (y / SHEET_H) * Math.PI * 2;
    bz +=
      bend.ruffle *
      Math.sin(along * 1.5 + x * 5 + bend.phase) *
      (0.5 - y / SHEET_H);
  }
  const angle = bend.twist * by;
  const bx = x * Math.cos(angle);
  bz += x * Math.sin(angle);
  out[0] = bx;
  out[1] = by;
  out[2] = bz;
}

/** Whether two bends would draw the same sheet. */
export const sameBend = (a: Bend, b: Bend) =>
  Math.abs(a.curl - b.curl) < 1e-4 &&
  Math.abs(a.twist - b.twist) < 1e-4 &&
  Math.abs(a.ruffle - b.ruffle) < 1e-4 &&
  Math.abs(a.phase - b.phase) < 1e-4;

/** Moves `value` toward `target` at `rate` per 60th of a second; true while it still moves. */
export function approach(
  state: { value: number },
  target: number,
  rate: number,
  delta: number
): boolean {
  const d = target - state.value;
  if (Math.abs(d) < 1e-4) {
    state.value = target;
    return false;
  }
  state.value += d * (1 - Math.pow(1 - rate, delta * 60));
  return true;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** The curl and twist scroll velocity asks for, in px per frame, capped so the sheet never rolls up. */
export function bendForScroll(
  velocity: number,
  rest: number,
  out: Bend = { ...FLAT }
): Bend {
  const v = clamp(velocity / 60, -1, 1);
  out.curl = clamp(rest + v * 1.4, -0.6, 2.4);
  out.twist = v * 0.4;
  out.ruffle = 0;
  out.phase = 0;
  return out;
}
