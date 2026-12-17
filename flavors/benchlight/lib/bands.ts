/**
 * How big the next band of a sheet drawn on the GPU should be. A band is
 * fenced and the fence looked at now and then (a frame apart, or so); how
 * long a band took is known only to the look that saw it done. So a band
 * done by the first look after it was drawn, and quickly, doubles the
 * next; one still drawing at the first look, and long, halves it; any
 * other keeps it. Where every frame waits on the GPU anyway (a software GL
 * reads the canvas back at each commit), a band is always done by the
 * next look but never quickly: it keeps its size rather than growing
 * until one band holds a frame up.
 */

/** Milliseconds a band should take at most, and under which it is quick. */
export const BAND_SLOW = 40;
export const BAND_QUICK = 20;

/**
 * Rows of the next band, from the last band's `rows`, how long it `took`
 * (ms; negative before the first band), whether it was done at the `first`
 * look, and the most rows a band may have.
 */
export function nextBand(
  rows: number,
  took: number,
  first: boolean,
  most: number
) {
  if (took < 0) return Math.min(most, rows);
  if (first && took < BAND_QUICK) return Math.min(most, rows * 2);
  if (!first && took > BAND_SLOW) return Math.max(1, Math.floor(rows / 2));
  return Math.min(most, rows);
}

/** The first band of a sheet `w` pixels wide: about 16 thousand pixels. */
export const firstBand = (w: number) =>
  Math.max(1, Math.round(16384 / Math.max(1, w)));
