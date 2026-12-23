/**
 * The tissue guard over a plate (the project page): one sheet of thin
 * paper bound at the spine. Lifting it rolls its free edge over toward the
 * spine, the way a page turns: the paper near the spine still lies on the
 * plate, the paper past the fold line wraps round a roll and lies back on
 * itself, its other face up. `lift` runs from 0 (laid flat over the plate)
 * to 1 (turned over past the spine, off the plate). Pure, so the page's
 * drag and the button write the same numbers.
 *
 * Positions are in sheet widths across the plate, measured from the spine
 * (`p`, 0 at the spine, 1 at the free edge), and up toward the reader
 * (`z`). The page projects them and draws the sheet as one surface.
 */

/** The tissue as the page is first drawn: laid flat, one whole sheet. */
export const RESTING = 0;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** The roll's radius at a lift, sheet widths: tighter at first, looser as it turns. */
export function rollRadius(lift: number): number {
  return 0.05 + 0.05 * clamp01(lift);
}

/**
 * Where the fold line stands at a lift, as a share of the width from the
 * spine: at the free edge at rest, and past the spine by the roll's
 * radius at the full lift, so the whole roll has left the plate.
 */
export function foldAt(lift: number): number {
  const t = clamp01(lift);
  return 1 - t * (1 + rollRadius(t));
}

/** Samples along the roll's lower half (front face) and upper half (back face). */
export const LOWER = 10;
export const UPPER = 12;

/**
 * The lifted paper as the page draws it, written into preallocated arrays
 * of (`p`, `z`) pairs: `front`, the roll's lower half, whose printed face
 * still shows; then `back`, the roll's upper half and the paper lying back
 * on itself, its other face up. `frontN` and `backN` say how many points
 * each holds (0 when that part does not exist yet). `fold` is where the
 * sheet leaves the plate, `crest` the roll's outer edge, and `flipTo`
 * where the turned-back free edge lies (equal to `fold` until paper has
 * gone over the top of the roll).
 */
export type Curl = {
  front: Float64Array;
  back: Float64Array;
  frontN: number;
  backN: number;
  fold: number;
  radius: number;
  crest: number;
  flipTo: number;
};

export function makeCurl(): Curl {
  return {
    front: new Float64Array((LOWER + 1) * 2),
    back: new Float64Array((UPPER + 2) * 2),
    frontN: 0,
    backN: 0,
    fold: 1,
    radius: rollRadius(0),
    crest: 1,
    flipTo: 1,
  };
}

/** Where the paper `d` past the fold line (sheet widths) lies: [p, z]. */
export function placeOnRoll(
  d: number,
  fold: number,
  radius: number
): [number, number] {
  const half = Math.PI * radius;
  if (d <= half) {
    const a = d / radius;
    return [fold + radius * Math.sin(a), radius * (1 - Math.cos(a))];
  }
  return [fold - (d - half), 2 * radius];
}

/** Writes the curl for a lift into `out` and returns it. */
export function curlInto(lift: number, out: Curl): Curl {
  const fold = foldAt(lift);
  const radius = rollRadius(lift);
  const length = Math.max(0, 1 - fold);
  const quarter = (Math.PI * radius) / 2;
  const half = Math.PI * radius;
  out.fold = fold;
  out.radius = radius;
  out.crest = fold + radius * Math.sin(Math.min(length, quarter) / radius);
  out.flipTo = length > half ? fold - (length - half) : fold;
  out.frontN = 0;
  out.backN = 0;
  if (length <= 1e-6) return out;
  // The lower half of the roll, from the fold line out to the crest (or
  // to the free edge, while less than a quarter turn has lifted).
  const lowerEnd = Math.min(length, quarter);
  for (let i = 0; i <= LOWER; i++) {
    const [p, z] = placeOnRoll((lowerEnd * i) / LOWER, fold, radius);
    out.front[i * 2] = p;
    out.front[i * 2 + 1] = z;
  }
  out.frontN = LOWER + 1;
  if (length <= quarter) return out;
  // Over the crest and back toward the spine, then flat on top of itself.
  const upperEnd = Math.min(length, half);
  let n = 0;
  for (let i = 0; i <= UPPER; i++) {
    const d = quarter + ((upperEnd - quarter) * i) / UPPER;
    const [p, z] = placeOnRoll(d, fold, radius);
    out.back[n * 2] = p;
    out.back[n * 2 + 1] = z;
    n++;
  }
  if (length > half) {
    const [p, z] = placeOnRoll(length, fold, radius);
    out.back[n * 2] = p;
    out.back[n * 2 + 1] = z;
    n++;
  }
  out.backN = n;
  return out;
}

/** Below this lift the sheet still lies whole on the plate. */
export const LIES_FLAT = 0.002;

/** Eases a lift between two values for the toggle: slow out of rest, settling in. */
export function easeLift(from: number, to: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  return from + (to - from) * e;
}
