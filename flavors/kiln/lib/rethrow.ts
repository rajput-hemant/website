/**
 * "Throw it again": the caption's button asks the scene to throw the pot
 * on show once more. A listener set, so the page never imports the scene.
 *
 * A press held on the button is a hand on the clay: `rethrow(true)` starts
 * the throw (or picks it up where a hand left it) and the wall rises only
 * while held; `letGo(false)` rests it where it is, `letGo(true)` (a quick
 * tap) lets it run through to the firing. A click from the keyboard is a
 * whole throw: `rethrow(false)`.
 */
type Listener = (hand: "throw" | "hold" | "rest" | "run") => void;
const listeners = new Set<Listener>();

const send = (hand: Parameters<Listener>[0]) => {
  for (const listener of listeners) listener(hand);
};

export const rethrow = (hold = false) => send(hold ? "hold" : "throw");

export const letGo = (run: boolean) => send(run ? "run" : "rest");

export function onRethrow(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The other way: whether the scene has a throw standing where a hand let go
 * of it, unfired, so the button can say how to finish it. Last value kept.
 */
let standing = false;
const standingListeners = new Set<(standing: boolean) => void>();

export function setStanding(next: boolean) {
  if (next === standing) return;
  standing = next;
  for (const listener of standingListeners) listener(next);
}

export const isStanding = () => standing;

export function onStanding(listener: (standing: boolean) => void) {
  standingListeners.add(listener);
  return () => {
    standingListeners.delete(listener);
  };
}
