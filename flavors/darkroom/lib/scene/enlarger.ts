/**
 * The enlarger head over the project page's tray: how high the reader has
 * raised it, 0 (the whole frame on the paper) to 1 (a tight crop). A tiny
 * store with no three.js in it, so the DOM control, the poster and the
 * scene chunk read one value.
 */
export const MAX_ENLARGE = 2.2;

let height = 0;
const listeners = new Set<() => void>();

export const enlargerHeight = () => height;

/** How much of the frame the print shows magnified at a head height. */
export const enlargement = (h: number) =>
  1 + (MAX_ENLARGE - 1) * Math.min(1, Math.max(0, h));

export function setEnlargerHeight(next: number) {
  const value = Math.min(1, Math.max(0, next));
  if (value === height) return;
  height = value;
  for (const listener of listeners) listener();
}

export function subscribeEnlarger(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The head height, 0 to 100, for a pointer at `y` on a column whose top is
 * `top` and whose travel is `travel` px: the top of the column is all the
 * way up. Clamped, and rounded to whole steps like the range input.
 */
export function heightAt(y: number, top: number, travel: number) {
  if (travel <= 0) return 0;
  const up = 1 - (y - top) / travel;
  return Math.round(Math.min(1, Math.max(0, up)) * 100);
}

/**
 * How much longer a print needs at a head height: the lamp's light spreads
 * over the square of the enlargement (the inverse-square rule printers use
 * when they raise the head), so a 2x print needs four times the exposure.
 */
export const exposureFactor = (h: number) => enlargement(h) ** 2;

/** The test strip's base steps double from 2 s, as the lab's strips do. */
export const stepSeconds = (step: number, h: number) =>
  2 ** (step + 1) * exposureFactor(h);

/** A step's time as printed on the strip: tenths under ten seconds. */
export const secondsText = (s: number) =>
  `${s < 10 ? (Math.round(s * 10) / 10).toString() : Math.round(s).toString()} s`;

/** What a screen reader hears for a head height (0 to 100). */
export const enlargerText = (value: number) => {
  const h = value / 100;
  const base = `Head ${value}% up, print ${enlargement(h).toFixed(1)} times`;
  return value === 0
    ? base
    : `${base}, exposures ${exposureFactor(h).toFixed(1)} times as long`;
};
