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
