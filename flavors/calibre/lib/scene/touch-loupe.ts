/**
 * The loupe held by a finger: written by the ring's touch handlers and read
 * by the frame loop, like the shared `input` (which reports no hover for
 * touch). `px`/`py` are -1..1 over the case's slot.
 */
export const touchLoupe = { on: false, px: 0, py: 0 };

/** How long a finger rests before the loupe comes up, ms. */
export const HOLD_MS = 380;
/** Movement that cancels a hold (a scroll or a turn wins), px. */
export const HOLD_SLOP = 8;

/** A point in the box as -1..1, y up, as the scene reads the pointer. */
export function toPane(
  x: number,
  y: number,
  box: { left: number; top: number; width: number; height: number }
): { px: number; py: number } {
  const w = Math.max(1, box.width);
  const h = Math.max(1, box.height);
  return {
    px: ((x - box.left) / w) * 2 - 1,
    py: -(((y - box.top) / h) * 2 - 1),
  };
}

const MOVED = "calibre:loupe";

/** Asks the scene for a frame: the held loupe moved, came up or went away. */
export function loupeMoved() {
  window.dispatchEvent(new Event(MOVED));
}

export function onLoupeMoved(listener: () => void) {
  window.addEventListener(MOVED, listener);
  return () => window.removeEventListener(MOVED, listener);
}
