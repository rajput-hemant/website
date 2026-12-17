/**
 * Gusts asked for by the page (the "Let the wind blow" button), read by the
 * live sky. The pointer over the stage is a wind of its own; this is the
 * keyboard's and the screen reader's way in. A gust is a wind velocity in
 * frames per second, across (x) and up (y).
 */
type Gust = readonly [number, number];

let pending: Gust | null = null;
const listeners = new Set<() => void>();

/** Asks for a gust; the sky takes it on its next frame. */
export function requestGust(gust: Gust) {
  pending = gust;
  for (const listener of listeners) listener();
}

/** The waiting gust, once: taking it clears it. */
export function takeGust(): Gust | null {
  const gust = pending;
  pending = null;
  return gust;
}

export function onGust(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
