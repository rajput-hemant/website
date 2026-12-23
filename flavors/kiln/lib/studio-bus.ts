import type { GlazeId } from "./vessel/glaze";

/**
 * What the page asks of the studio beyond which pot to show: how the next
 * pot arrives, a test dip in another glaze, and the section cut. Plain
 * listener sets with the last value kept, so the page never imports the
 * scene, and a scene that mounts later starts from what the page shows.
 */

/** "throw" raises it from a lump; "present" sets it down and turns it to its best side. */
export type Entrance = "throw" | "present";

let entrance: Entrance = "throw";
let dipped: GlazeId | null = null;
let cut = 0;

const dipListeners = new Set<(glaze: GlazeId | null) => void>();
const cutListeners = new Set<(amount: number) => void>();

/** Set before the board changes; read by the studio when it does. */
export function setEntrance(next: Entrance) {
  entrance = next;
}

export const currentEntrance = () => entrance;

/** Dips the pot on show in `glaze`; null returns it to its own. */
export function dip(glaze: GlazeId | null) {
  if (glaze === dipped) return;
  dipped = glaze;
  for (const listener of dipListeners) listener(glaze);
}

export const currentDip = () => dipped;

export function onDip(listener: (glaze: GlazeId | null) => void) {
  dipListeners.add(listener);
  return () => {
    dipListeners.delete(listener);
  };
}

/** Cuts the pot on show, 0 (whole) to 1 (through the axis). */
export function setCut(amount: number) {
  const next = Math.min(1, Math.max(0, amount));
  if (next === cut) return;
  cut = next;
  for (const listener of cutListeners) listener(next);
}

export const currentCut = () => cut;

export function onCut(listener: (amount: number) => void) {
  cutListeners.add(listener);
  return () => {
    cutListeners.delete(listener);
  };
}

/** A page that leaves puts the studio back: whole, in its own glaze, thrown. */
export function resetStudio() {
  dip(null);
  setCut(0);
  entrance = "throw";
}
