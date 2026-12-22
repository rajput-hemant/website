import type { Figure } from "./figure";

/**
 * The figure the projects index's two dials set, written by the page and
 * read by the live scene, which draws it on the card. Like the page's
 * hover it lives on the page, so it holds while the scene sleeps or is
 * absent, and the page clears it when it goes. `version` moves with every
 * new figure, so the scene restarts the drawing only when it changes.
 */
let current: Figure | null = null;
let version = 0;
const listeners = new Set<() => void>();

export const dialFigureNow = () => current;
export const dialVersion = () => version;

export function setDialFigure(figure: Figure | null) {
  if (figure === current) return;
  current = figure;
  version += 1;
  for (const listener of listeners) listener();
}

export function onDialFigure(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
