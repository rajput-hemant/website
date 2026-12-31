/**
 * The Now page's ink fountain, as numbers the page and the 3D view share:
 * no three.js, so the key strip under the view lines up with the keys
 * without loading the scene.
 */

/** The share of the slot's width the duct spans at its middle; its keys line up with the strip. */
export const FOUNTAIN_SPAN = 0.86;

/** The most keys a fountain carries; a longer list shares the last. */
export const MAX_KEYS = 8;

/** One key per slip, at least one and at most {@link MAX_KEYS}. */
export const fountainKeys = (items: number) =>
  Math.max(1, Math.min(MAX_KEYS, Math.floor(items)));

/** Which key slip `i` opens. */
export const keyOf = (i: number, items: number) =>
  Math.min(fountainKeys(items) - 1, Math.max(0, i));
