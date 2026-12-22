/**
 * The tissue guard over a plate (the project page): a sheet of thin paper
 * bound at the spine, cut into `n` strips that each bend a little on the
 * one before, so the sheet curls instead of swinging like a board. `lift`
 * runs from 0 (laid flat over the plate) to 1 (raised off it, leaning over
 * the spine). The fold travels from the free edge toward the spine as the
 * sheet is lifted, so a small lift curls the corner and a full one stands
 * the whole sheet up. Pure, so the server draws the resting curl and the
 * page's drag writes the same numbers.
 */

/** Strips across the tissue, spine to free edge. */
export const STRIPS = 10;

/** How far a fully lifted tissue turns about the spine, degrees. */
export const MOST = 104;

/** The tissue as the page is first drawn: the corner turned up, an invitation. */
export const RESTING = 0.12;

/** How wide the fold is, in strips. */
const SPREAD = 1.25;

/**
 * The bend at each joint, spine first, in degrees (positive turns the
 * free edge up toward the reader and over toward the spine, for strips
 * hinged on their spine side). They sum to the whole turn, `MOST * lift`.
 */
export function tissueBends(lift: number, n = STRIPS): number[] {
  const t = Math.max(0, Math.min(1, lift));
  const total = MOST * t;
  // The fold starts past the free edge and travels to the spine.
  const fold = (n - 0.5) * (1 - t) + 0.5 * t;
  const weights: number[] = [];
  let sum = 0;
  for (let k = 0; k < n; k++) {
    const x = (k - fold) / SPREAD;
    const w = Math.exp(-0.5 * x * x);
    weights.push(w);
    sum += w;
  }
  return weights.map((w) => (sum > 0 ? (total * w) / sum : 0));
}

/** The bends as CSS angle strings, rounded to a tenth of a degree. */
export const bendText = (lift: number, n = STRIPS) =>
  tissueBends(lift, n).map(
    (deg) => `${(Math.round(deg * 10) / 10).toFixed(1)}deg`
  );

/** Eases a lift between two values for the toggle: slow out of rest, settling in. */
export function easeLift(from: number, to: number, t: number): number {
  const k = Math.max(0, Math.min(1, t));
  const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  return from + (to - from) * e;
}
