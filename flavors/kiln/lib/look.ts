import { ELEVATION } from "@/flavors/kiln/lib/vessel/plate";

/**
 * The view's tilt over the live pot, and the keyboard's turns of it: a
 * value and listener sets, so the page's controls ("Look inside", the
 * stage's unmount) never import the scene or its clock. The scene listens
 * (`bind-studio.ts`), eases the camera to the tilt and turns the pot.
 */

/** The most the view tilts above the catalogue's angle, radians (about 40 degrees). */
export const MAX_LIFT = 0.7;

/**
 * The least: the eye brought down to the pot's own height (the catalogue's
 * 8 degrees taken off), so the profile reads as the section draws it and
 * the foot sits on the shelf line.
 */
export const MIN_LIFT = -ELEVATION;

/** Where "Look inside" sets the view: the most a hand tilts it. */
export const LOOK_IN = MAX_LIFT;

/** One press of Up or Down, radians (10 degrees). */
export const LIFT_STEP = Math.PI / 18;

let lift = 0;
const liftListeners = new Set<() => void>();

/**
 * Tilts the view to `radians` above the catalogue's angle and leaves it
 * there: a tilt holds until it is changed or levelled, so the inside can
 * be looked at without holding on.
 */
export function setLift(radians: number) {
  const next = Math.max(MIN_LIFT, Math.min(MAX_LIFT, radians));
  if (next === lift) return;
  lift = next;
  for (const listener of liftListeners) listener();
}

/** The view's tilt now, radians above the catalogue's angle. */
export const currentLift = () => lift;

/** Called whenever the tilt changes, from a hand, a key or a button. */
export function onLift(listener: () => void) {
  liftListeners.add(listener);
  return () => {
    liftListeners.delete(listener);
  };
}

/** Puts the view back at the catalogue's angle, where the plate is drawn. */
export const level = () => setLift(0);

const turnListeners = new Set<(radians: number) => void>();

/** Asks the scene to turn the pot by `radians` (a key's eighth of a turn). */
export function turnPot(radians: number) {
  for (const listener of turnListeners) listener(radians);
}

export function onTurnPot(listener: (radians: number) => void) {
  turnListeners.add(listener);
  return () => {
    turnListeners.delete(listener);
  };
}

/**
 * How the stage's CSS shelf looks at a tilt of `lift` radians, against the
 * catalogue's angle: `depth` scales the shelf's top (seen more from above,
 * it reads deeper: the sine of the eye's angle), `edge` its front edge
 * (seen more from above, it reads thinner: the cosine). Both are 1 level.
 */
export function shelfView(lift: number): { depth: number; edge: number } {
  const angle = Math.max(0, ELEVATION + lift);
  return {
    depth: Math.sin(angle) / Math.sin(ELEVATION),
    edge: Math.cos(angle) / Math.cos(ELEVATION),
  };
}
