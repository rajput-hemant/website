/**
 * Which slot on the page holds the session's one canvas when two could:
 * the cover's fan or the index's travelling plate (Home has both). The
 * cover's fan claims it while it is on screen and gives it back when it
 * scrolls away; every other page has one slot and never asks. A tiny
 * external store, read with `useSyncExternalStore`. No DOM, no three.js.
 */
export type CanvasHolder = "cover" | "index";

let holder: CanvasHolder = "index";
const listeners = new Set<() => void>();

export const canvasHolder = (): CanvasHolder => holder;
/** Before hydration nothing claims the canvas: the page's own slot holds it. */
export const serverCanvasHolder = (): CanvasHolder => "index";

export function setCanvasHolder(next: CanvasHolder) {
  if (next === holder) return;
  holder = next;
  for (const listener of listeners) listener();
}

export function onCanvasHolder(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
