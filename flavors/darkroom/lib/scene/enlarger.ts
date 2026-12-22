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

/** What a screen reader hears for a head height (0 to 100). */
export const enlargerText = (value: number) =>
  `Head ${value}% up, print ${enlargement(value / 100).toFixed(1)} times`;
