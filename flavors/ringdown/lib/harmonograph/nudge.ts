/**
 * Pushes asked for by the page (the "Set it swinging" button), read by the
 * live scene. The scene's own pointer input pushes it directly; this is the
 * keyboard's and the screen reader's way in. A push is a velocity on the
 * two pen pendulums, in figure units per swing.
 */
type Push = readonly [number, number];

let pending: Push | null = null;
const listeners = new Set<() => void>();

/** Asks for a push; the scene takes it on its next frame. */
export function requestNudge(push: Push) {
  pending = push;
  for (const listener of listeners) listener();
}

/** The waiting push, once: taking it clears it. */
export function takeNudge(): Push | null {
  const push = pending;
  pending = null;
  return push;
}

export function onNudge(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
